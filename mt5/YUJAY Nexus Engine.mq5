//+------------------------------------------------------------------+
//| YUJAY Nexus Engine - MT5 account reporter                            |
//| Telemetry only: this EA does NOT place, modify, or close orders.   |
//+------------------------------------------------------------------+
#property strict
#property version   "1.10"
#property description "Pairs an MT5 terminal with YUJAY Nexus and reports account metrics. No trade execution."

input string InpApiBaseUrl       = "https://yujay-trading-nexus.onrender.com";
input string InpPairingCode      = "";       // One-time code from the YUJAY website
input int    InpHeartbeatSeconds = 30;
input int    InpRequestTimeoutMs = 10000;

string g_deviceToken = "";
string g_apiBaseUrl  = "";
string g_syncCursorName = "";
long   g_lastSyncedTicket = 0;

// Escape text before placing it inside a JSON string.
string JsonEscape(const string value)
{
   string out = value;
   StringReplace(out, "\\", "\\\\");
   StringReplace(out, "\"", "\\\"");
   StringReplace(out, "\r", "\\r");
   StringReplace(out, "\n", "\\n");
   StringReplace(out, "\t", "\\t");
   return out;
}

string TrimTrailingSlash(string value)
{
   StringTrimLeft(value);
   StringTrimRight(value);
   int length = StringLen(value);
   if(length > 0 && StringSubstr(value, length - 1, 1) == "/")
      value = StringSubstr(value, 0, length - 1);
   return value;
}

bool PostJson(const string path,
              const string payload,
              const string bearerToken,
              string &responseText,
              int &httpStatus)
{
   string url = g_apiBaseUrl + path;
   string headers = "Content-Type: application/json\r\n";
   if(bearerToken != "")
      headers += "Authorization: Bearer " + bearerToken + "\r\n";

   char requestData[];
   int copied = StringToCharArray(payload, requestData, 0, WHOLE_ARRAY, CP_UTF8);
   if(copied > 0)
      ArrayResize(requestData, copied - 1); // Remove terminating null byte.

   char responseData[];
   string responseHeaders = "";
   ResetLastError();
   httpStatus = WebRequest("POST", url, headers, InpRequestTimeoutMs,
                           requestData, responseData, responseHeaders);
   if(httpStatus == -1)
   {
      int errorCode = GetLastError();
      PrintFormat("YUJAY Nexus: WebRequest failed. Error %d. Check MT5 WebRequest URL permissions.", errorCode);
      responseText = "";
      return false;
   }

   responseText = CharArrayToString(responseData, 0, -1, CP_UTF8);
   return (httpStatus >= 200 && httpStatus < 300);
}

// The server returns a simple JSON token string. The token contains no escaped characters.
string ExtractJsonString(const string json, const string key)
{
   string marker = "\"" + key + "\"";
   int keyPos = StringFind(json, marker);
   if(keyPos < 0)
      return "";

   int colonPos = StringFind(json, ":", keyPos + StringLen(marker));
   if(colonPos < 0)
      return "";

   int quoteStart = StringFind(json, "\"", colonPos + 1);
   if(quoteStart < 0)
      return "";

   int quoteEnd = StringFind(json, "\"", quoteStart + 1);
   if(quoteEnd < 0)
      return "";

   return StringSubstr(json, quoteStart + 1, quoteEnd - quoteStart - 1);
}

bool PairTerminal()
{
   string code = InpPairingCode;
   StringTrimLeft(code);
   StringTrimRight(code);
   StringToUpper(code);

   if(StringLen(code) != 10)
   {
      Print("YUJAY Nexus: Enter a fresh 10-character pairing code in the EA Inputs, then attach the EA again.");
      return false;
   }

   string server = AccountInfoString(ACCOUNT_SERVER);
   long login = AccountInfoInteger(ACCOUNT_LOGIN);
   string payload = "{"
      + "\"code\":\"" + JsonEscape(code) + "\","
      + "\"brokerServer\":\"" + JsonEscape(server) + "\","
      + "\"accountLogin\":\"" + IntegerToString(login) + "\""
      + "}";

   string response;
   int status = 0;
   if(!PostJson("/api/mt5/pairing/claim", payload, "", response, status))
   {
      PrintFormat("YUJAY Nexus: Pairing failed. HTTP %d. Response: %s", status, response);
      return false;
   }

   g_deviceToken = ExtractJsonString(response, "token");
   if(g_deviceToken == "")
   {
      Print("YUJAY Nexus: Pairing response did not contain a device token.");
      return false;
   }

   Print("YUJAY Nexus: MT5 terminal paired successfully. Device token is held in memory only.");
   return true;
}

string BuildAccountPayload()
{
   ENUM_ACCOUNT_TRADE_MODE tradeMode =
      (ENUM_ACCOUNT_TRADE_MODE)AccountInfoInteger(ACCOUNT_TRADE_MODE);
   bool isDemo = (tradeMode == ACCOUNT_TRADE_MODE_DEMO ||
                  tradeMode == ACCOUNT_TRADE_MODE_CONTEST);

   double balance = AccountInfoDouble(ACCOUNT_BALANCE);
   double equity = AccountInfoDouble(ACCOUNT_EQUITY);
   double profit = AccountInfoDouble(ACCOUNT_PROFIT);
   double margin = AccountInfoDouble(ACCOUNT_MARGIN);
   double freeMargin = AccountInfoDouble(ACCOUNT_MARGIN_FREE);
   double marginLevel = AccountInfoDouble(ACCOUNT_MARGIN_LEVEL);
   long leverage = AccountInfoInteger(ACCOUNT_LEVERAGE);
   long login = AccountInfoInteger(ACCOUNT_LOGIN);

   string account = "{"
      + "\"brokerServer\":\"" + JsonEscape(AccountInfoString(ACCOUNT_SERVER)) + "\","
      + "\"login\":\"" + IntegerToString(login) + "\","
      + "\"demo\":" + (isDemo ? "true" : "false") + ","
      + "\"balance\":" + DoubleToString(balance, 2) + ","
      + "\"equity\":" + DoubleToString(equity, 2) + ","
      + "\"profit\":" + DoubleToString(profit, 2) + ","
      + "\"margin\":" + DoubleToString(margin, 2) + ","
      + "\"freeMargin\":" + DoubleToString(freeMargin, 2) + ","
      + "\"marginLevel\":" + DoubleToString(marginLevel, 2) + ","
      + "\"currency\":\"" + JsonEscape(AccountInfoString(ACCOUNT_CURRENCY)) + "\","
      + "\"company\":\"" + JsonEscape(AccountInfoString(ACCOUNT_COMPANY)) + "\","
      + "\"name\":\"" + JsonEscape(AccountInfoString(ACCOUNT_NAME)) + "\","
      + "\"tradeMode\":\"" + JsonEscape(EnumToString(tradeMode)) + "\","
      + "\"leverage\":" + IntegerToString(leverage)
      + "}";

   return "{\"account\":" + account + "}";
}

// Re-sends the latest 30 days of closed exit deals. The server deduplicates by
// account + deal ticket, so repeating this window is safe after reconnects.
bool SendClosedDeals()
{
   if(!HistorySelect(0, TimeCurrent()))
   {
      PrintFormat("YUJAY Nexus: Could not select deal history. Error %d", GetLastError());
      return false;
   }

   string deals = "[";
   int count = 0;
   int total = HistoryDealsTotal();
   long batchLastTicket = g_lastSyncedTicket;
   for(int i = 0; i < total && count < 100; i++)
   {
      ulong ticket = HistoryDealGetTicket(i);
      if(ticket == 0 || (long)ticket <= g_lastSyncedTicket) continue;
      ENUM_DEAL_ENTRY entry = (ENUM_DEAL_ENTRY)HistoryDealGetInteger(ticket, DEAL_ENTRY);
      if(entry != DEAL_ENTRY_OUT && entry != DEAL_ENTRY_OUT_BY && entry != DEAL_ENTRY_INOUT)
         continue;

      string symbol = HistoryDealGetString(ticket, DEAL_SYMBOL);
      datetime dealTime = (datetime)HistoryDealGetInteger(ticket, DEAL_TIME);
      double volume = HistoryDealGetDouble(ticket, DEAL_VOLUME);
      double price = HistoryDealGetDouble(ticket, DEAL_PRICE);
      double profit = HistoryDealGetDouble(ticket, DEAL_PROFIT);
      double commission = HistoryDealGetDouble(ticket, DEAL_COMMISSION);
      double swap = HistoryDealGetDouble(ticket, DEAL_SWAP);
      double fee = HistoryDealGetDouble(ticket, DEAL_FEE);
      long positionId = HistoryDealGetInteger(ticket, DEAL_POSITION_ID);
      long magic = HistoryDealGetInteger(ticket, DEAL_MAGIC);
      string comment = HistoryDealGetString(ticket, DEAL_COMMENT);
      string type = EnumToString((ENUM_DEAL_TYPE)HistoryDealGetInteger(ticket, DEAL_TYPE));

      if(count > 0) deals += ",";
      deals += "{"
         + "\"ticket\":\"" + IntegerToString((long)ticket) + "\","
         + "\"positionId\":\"" + IntegerToString(positionId) + "\","
         + "\"symbol\":\"" + JsonEscape(symbol) + "\","
         + "\"type\":\"" + JsonEscape(type) + "\","
         + "\"volume\":" + DoubleToString(volume, 8) + ","
         + "\"price\":" + DoubleToString(price, 10) + ","
         + "\"profit\":" + DoubleToString(profit, 2) + ","
         + "\"commission\":" + DoubleToString(commission, 2) + ","
         + "\"swap\":" + DoubleToString(swap, 2) + ","
         + "\"fee\":" + DoubleToString(fee, 2) + ","
         + "\"time\":" + IntegerToString((long)dealTime) + ","
         + "\"magic\":\"" + IntegerToString(magic) + "\","
         + "\"comment\":\"" + JsonEscape(comment) + "\""
         + "}";
      count++;
      batchLastTicket = (long)ticket;
   }
   deals += "]";
   if(count == 0) return true;

   string response;
   int status = 0;
   bool ok = PostJson("/api/mt5/deals/sync", "{\"deals\":" + deals + "}",
                      g_deviceToken, response, status);
   if(!ok)
   {
      PrintFormat("YUJAY Nexus: Closed-deal sync failed. HTTP %d. Response: %s", status, response);
      if(status == 401) g_deviceToken = "";
      return false;
   }
   g_lastSyncedTicket = batchLastTicket;
   GlobalVariableSet(g_syncCursorName, (double)g_lastSyncedTicket);
   PrintFormat("YUJAY Nexus: Closed-deal history sync sent. Deals in batch: %d | Cursor: %I64d", count, g_lastSyncedTicket);
   return true;
}

bool SendHeartbeat()
{
   if(g_deviceToken == "")
      return false;

   string response;
   int status = 0;
   bool ok = PostJson("/api/mt5/heartbeat", BuildAccountPayload(),
                      g_deviceToken, response, status);

   if(ok)
   {
      PrintFormat("YUJAY Nexus: Account snapshot sent. Balance %.2f | Equity %.2f | Free margin %.2f",
                  AccountInfoDouble(ACCOUNT_BALANCE),
                  AccountInfoDouble(ACCOUNT_EQUITY),
                  AccountInfoDouble(ACCOUNT_MARGIN_FREE));
      return true;
   }

   if(status == 401)
   {
      g_deviceToken = "";
      Print("YUJAY Nexus: Device session rejected. Generate a NEW pairing code on the website and re-pair this terminal.");
   }
   else
   {
      PrintFormat("YUJAY Nexus: Heartbeat failed. HTTP %d. Response: %s", status, response);
   }
   return false;
}

int OnInit()
{
   g_apiBaseUrl = TrimTrailingSlash(InpApiBaseUrl);
   g_syncCursorName = "YUJAY_D_" + IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN)) + "_" + StringSubstr(AccountInfoString(ACCOUNT_SERVER), 0, 18);
   if(GlobalVariableCheck(g_syncCursorName))
      g_lastSyncedTicket = (long)GlobalVariableGet(g_syncCursorName);
   if(g_apiBaseUrl == "")
   {
      Print("YUJAY Nexus: API base URL is empty.");
      return INIT_FAILED;
   }

   if(!PairTerminal())
      return INIT_FAILED;

   int interval = MathMax(10, InpHeartbeatSeconds);
   if(!EventSetTimer(interval))
   {
      PrintFormat("YUJAY Nexus: Could not start heartbeat timer. Error %d", GetLastError());
      return INIT_FAILED;
   }

   SendHeartbeat();
   SendClosedDeals();
   Print("YUJAY Nexus: Account reporter active. This EA is telemetry-only; order execution is disabled.");
   return INIT_SUCCEEDED;
}

void OnDeinit(const int reason)
{
   EventKillTimer();
   g_deviceToken = "";
   Print("YUJAY Nexus: Account reporter stopped. No orders were sent by this EA.");
}

void OnTimer()
{
   SendHeartbeat();
   SendClosedDeals();
}

void OnTick()
{
   // Intentionally empty. This connector reports account data only.
}
//+------------------------------------------------------------------+
