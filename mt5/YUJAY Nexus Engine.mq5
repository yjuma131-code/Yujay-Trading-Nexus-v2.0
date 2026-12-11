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
}

void OnTick()
{
   // Intentionally empty. This connector reports account data only.
}
//+------------------------------------------------------------------+
