//+------------------------------------------------------------------+
//| YUJAY Nexus Engine - MT5 account reporter                            |
//| Telemetry only: this EA does NOT place, modify, or close orders.   |
//+------------------------------------------------------------------+
#property strict
#property version   "1.14"
#property description "Pairs an MT5 terminal with YUJAY Nexus, reports account metrics and provides cashflow-adjusted demo-only risk checks, server risk telemetry and preflight polling. No trade execution."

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

bool GetJson(const string path,
             const string bearerToken,
             string &responseText,
             int &httpStatus)
{
   string url = g_apiBaseUrl + path;
   string headers = "Accept: application/json\r\n";
   if(bearerToken != "")
      headers += "Authorization: Bearer " + bearerToken + "\r\n";

   char requestData[];
   ArrayResize(requestData, 0);
   char responseData[];
   string responseHeaders = "";
   ResetLastError();
   httpStatus = WebRequest("GET", url, headers, InpRequestTimeoutMs,
                           requestData, responseData, responseHeaders);
   if(httpStatus == -1)
   {
      int errorCode = GetLastError();
      PrintFormat("YUJAY Nexus: Command poll WebRequest failed. Error %d.", errorCode);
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

bool ExtractJsonNumber(const string json, const string key, double &value)
{
   value = 0.0;
   string marker = "\"" + key + "\"";
   int keyPos = StringFind(json, marker);
   if(keyPos < 0) return false;
   int colonPos = StringFind(json, ":", keyPos + StringLen(marker));
   if(colonPos < 0) return false;

   int start = colonPos + 1;
   int length = StringLen(json);
   while(start < length)
   {
      ushort ch = StringGetCharacter(json, start);
      if(ch != 32 && ch != 9 && ch != 10 && ch != 13) break;
      start++;
   }
   int finish = start;
   while(finish < length)
   {
      string ch = StringSubstr(json, finish, 1);
      if(StringFind("0123456789+-.eE", ch) < 0) break;
      finish++;
   }
   if(finish <= start) return false;
   value = StringToDouble(StringSubstr(json, start, finish - start));
   return MathIsValidNumber(value);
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

bool GetDailyDrawdown(double &startingBalance, double &lossPct, string &reason);

string BuildAccountPayload()
{
   ENUM_ACCOUNT_TRADE_MODE tradeMode =
      (ENUM_ACCOUNT_TRADE_MODE)AccountInfoInteger(ACCOUNT_TRADE_MODE);
   bool isDemo = (tradeMode == ACCOUNT_TRADE_MODE_DEMO);

   double balance = AccountInfoDouble(ACCOUNT_BALANCE);
   double equity = AccountInfoDouble(ACCOUNT_EQUITY);
   double profit = AccountInfoDouble(ACCOUNT_PROFIT);
   double margin = AccountInfoDouble(ACCOUNT_MARGIN);
   double freeMargin = AccountInfoDouble(ACCOUNT_MARGIN_FREE);
   double marginLevel = AccountInfoDouble(ACCOUNT_MARGIN_LEVEL);
   long leverage = AccountInfoInteger(ACCOUNT_LEVERAGE);
   long login = AccountInfoInteger(ACCOUNT_LOGIN);
   double dailyStartEquity = 0.0;
   double dailyDrawdownPct = 0.0;
   string dailyRiskReason = "";
   bool dailyRiskVerified = GetDailyDrawdown(dailyStartEquity, dailyDrawdownPct, dailyRiskReason);
   int openPositions = PositionsTotal();
   int pendingOrders = OrdersTotal();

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
      + "\"dailyRiskVerified\":" + (dailyRiskVerified ? "true" : "false") + ","
      + "\"dailyDrawdownPct\":" + DoubleToString(dailyDrawdownPct, 4) + ","
      + "\"maxRiskPerTradePct\":0.5,"
      + "\"openPositions\":" + IntegerToString(openPositions) + ","
      + "\"pendingOrders\":" + IntegerToString(pendingOrders) + ","
      + "\"dailyRiskReason\":\"" + JsonEscape(dailyRiskReason) + "\","
      + "\"currency\":\"" + JsonEscape(AccountInfoString(ACCOUNT_CURRENCY)) + "\","
      + "\"company\":\"" + JsonEscape(AccountInfoString(ACCOUNT_COMPANY)) + "\","
      + "\"name\":\"" + JsonEscape(AccountInfoString(ACCOUNT_NAME)) + "\","
      + "\"tradeMode\":\"" + JsonEscape(EnumToString(tradeMode)) + "\","
      + "\"leverage\":" + IntegerToString(leverage)
      + "}";

   return "{\"account\":" + account + "}";
}

// -------------------------------------------------------------------
// Independent terminal-side demo risk gate.
// These checks feed the command preflight handler below. The handler is deliberately non-executing.
// -------------------------------------------------------------------
#define NEXUS_MAX_RISK_PER_TRADE_PCT 0.5
#define NEXUS_MAX_DAILY_LOSS_PCT     2.0
#define NEXUS_MAX_OPEN_POSITIONS     1

int VolumePrecision(const double step)
{
   for(int digits = 0; digits <= 8; digits++)
      if(MathAbs(step - NormalizeDouble(step, digits)) < 0.000000001)
         return digits;
   return 8;
}

bool IsDemoTradingAccount(string &reason)
{
   ENUM_ACCOUNT_TRADE_MODE mode =
      (ENUM_ACCOUNT_TRADE_MODE)AccountInfoInteger(ACCOUNT_TRADE_MODE);
   if(mode != ACCOUNT_TRADE_MODE_DEMO)
   {
      reason = "Safety lock: only a DEMO account is permitted.";
      return false;
   }
   return true;
}

// Balance cash movements are neutralised in the daily risk baseline.
// Credit is tracked separately because MT5 reports it outside ACCOUNT_BALANCE.
bool IsDailyBalanceCashFlowDealType(const ENUM_DEAL_TYPE dealType)
{
   return (dealType == DEAL_TYPE_BALANCE ||
           dealType == DEAL_TYPE_BONUS ||
           dealType == DEAL_TYPE_CORRECTION ||
           dealType == DEAL_DIVIDEND ||
           dealType == DEAL_DIVIDEND_FRANKED);
}

bool GetDailyDrawdown(double &startingBalance, double &lossPct, string &reason)
{
   startingBalance = 0.0;
   lossPct = 0.0;
   reason = "";

   MqlDateTime today;
   TimeToStruct(TimeCurrent(), today);
   today.hour = 0;
   today.min = 0;
   today.sec = 0;
   const datetime dayStart = StructToTime(today);
   const datetime now = TimeCurrent();

   if(now <= dayStart || !HistorySelect(dayStart, now))
   {
      reason = "Could not verify the complete current broker-day history; trading blocked.";
      return false;
   }

   double realisedTradingPnl = 0.0;
   double balanceCashFlows = 0.0;
   double creditCashFlows = 0.0;
   const int totalDeals = HistoryDealsTotal();
   for(int i = 0; i < totalDeals; i++)
   {
      const ulong ticket = HistoryDealGetTicket(i);
      if(ticket == 0)
      {
         reason = "Account history contains an unreadable deal; trading blocked.";
         return false;
      }

      const ENUM_DEAL_TYPE dealType =
         (ENUM_DEAL_TYPE)HistoryDealGetInteger(ticket, DEAL_TYPE);
      const double netDealAmount =
         HistoryDealGetDouble(ticket, DEAL_PROFIT) +
         HistoryDealGetDouble(ticket, DEAL_COMMISSION) +
         HistoryDealGetDouble(ticket, DEAL_SWAP) +
         HistoryDealGetDouble(ticket, DEAL_FEE);

      if(!MathIsValidNumber(netDealAmount))
      {
         reason = "Account history contains an invalid deal amount; trading blocked.";
         return false;
      }

      if(dealType == DEAL_TYPE_CREDIT)
         creditCashFlows += netDealAmount;
      else if(IsDailyBalanceCashFlowDealType(dealType))
         balanceCashFlows += netDealAmount;
      else
         realisedTradingPnl += netDealAmount;
   }

   const double balance = AccountInfoDouble(ACCOUNT_BALANCE);
   const double credit = AccountInfoDouble(ACCOUNT_CREDIT);
   const double equity = AccountInfoDouble(ACCOUNT_EQUITY);
   if(!MathIsValidNumber(balance) || !MathIsValidNumber(credit) ||
      !MathIsValidNumber(equity) || balance <= 0.0 || equity <= 0.0)
   {
      reason = "Current account balance, credit or equity is invalid; trading blocked.";
      return false;
   }

   // Reconstruct opening account equity. Balance-changing cash flows and
   // credit movements are separated because MT5 stores credit outside balance.
   startingBalance = balance + credit - realisedTradingPnl -
                     balanceCashFlows - creditCashFlows;
   double cashflowAdjustedEquity = equity -
                                   balanceCashFlows - creditCashFlows;

   // A newly funded demo account can legitimately have zero opening equity
   // before its first deposit today. In that case anchor the daily baseline
   // to the first funded balance, reconstructed from current balance and
   // today's realised trading P/L. This preserves the loss calculation while
   // avoiding a false verification failure on a zero opening balance.
   if(!MathIsValidNumber(startingBalance) ||
      !MathIsValidNumber(cashflowAdjustedEquity))
   {
      reason = "Daily risk baseline contains an invalid value; trading blocked.";
      return false;
   }
   if(startingBalance <= 0.0 || cashflowAdjustedEquity <= 0.0)
   {
      startingBalance = balance + credit - realisedTradingPnl;
      cashflowAdjustedEquity = equity;
   }
   if(!MathIsValidNumber(startingBalance) ||
      !MathIsValidNumber(cashflowAdjustedEquity) ||
      startingBalance <= 0.0 || cashflowAdjustedEquity <= 0.0)
   {
      reason = "Daily risk baseline remains invalid after first-funding adjustment; trading blocked.";
      return false;
   }

   const double lossMoney = MathMax(0.0, startingBalance - cashflowAdjustedEquity);
   lossPct = lossMoney / startingBalance * 100.0;
   if(!MathIsValidNumber(lossPct) || lossPct < 0.0)
   {
      reason = "Daily drawdown calculation is invalid; trading blocked.";
      return false;
   }
   if(lossPct >= NEXUS_MAX_DAILY_LOSS_PCT)
   {
      reason = StringFormat("Daily loss stop reached (%.2f%% / %.2f%%).",
                            lossPct, NEXUS_MAX_DAILY_LOSS_PCT);
      return false;
   }
   return true;
}

bool CountAccountPositions(int &positionCount)
{
   // Count both open positions and pending orders. A pending order can fill
   // after preflight and otherwise bypass the account-wide one-exposure cap.
   positionCount = 0;
   for(int i = PositionsTotal() - 1; i >= 0; i--)
   {
      const ulong ticket = PositionGetTicket(i);
      if(ticket != 0) positionCount++;
   }
   for(int i = OrdersTotal() - 1; i >= 0; i--)
   {
      const ulong ticket = OrderGetTicket(i);
      if(ticket != 0) positionCount++;
   }
   return true;
}

// Calculates a broker-valid lot size using OrderCalcProfit in account currency.
// No fixed pip-value assumptions are used. This function never sends an order.
bool CalculateSafeDemoVolume(const string symbol,
                             const bool isBuy,
                             const double entryPrice,
                             const double stopLoss,
                             const double takeProfit,
                             double &safeLots,
                             string &reason)
{
   safeLots = 0.0;
   reason = "";

   if(!IsDemoTradingAccount(reason)) return false;
   if(symbol == "" || entryPrice <= 0.0 || stopLoss <= 0.0 || takeProfit <= 0.0)
   {
      reason = "Symbol, entry, stop loss and take profit must be valid.";
      return false;
   }
   if(isBuy ? !(stopLoss < entryPrice && takeProfit > entryPrice)
            : !(stopLoss > entryPrice && takeProfit < entryPrice))
   {
      reason = "Stop loss and take profit are on the wrong side of the entry.";
      return false;
   }
   if(!SymbolSelect(symbol, true))
   {
      reason = "Broker symbol is unavailable in Market Watch.";
      return false;
   }

   const long tradeMode = SymbolInfoInteger(symbol, SYMBOL_TRADE_MODE);
   if(tradeMode == SYMBOL_TRADE_MODE_DISABLED ||
      tradeMode == SYMBOL_TRADE_MODE_CLOSEONLY ||
      (isBuy && tradeMode == SYMBOL_TRADE_MODE_SHORTONLY) ||
      (!isBuy && tradeMode == SYMBOL_TRADE_MODE_LONGONLY))
   {
      reason = "Broker does not currently permit this trade direction.";
      return false;
   }

   int openPositions = 0;
   CountAccountPositions(openPositions);
   if(openPositions >= NEXUS_MAX_OPEN_POSITIONS)
   {
      reason = "Account-wide maximum of one open position or pending order has been reached.";
      return false;
   }

   double dayStartBalance = 0.0;
   double dailyLossPct = 0.0;
   if(!GetDailyDrawdown(dayStartBalance, dailyLossPct, reason)) return false;

   const double equity = AccountInfoDouble(ACCOUNT_EQUITY);
   const double maxRiskMoney = equity * NEXUS_MAX_RISK_PER_TRADE_PCT / 100.0;
   if(maxRiskMoney <= 0.0)
   {
      reason = "Available equity is too low for risk calculation.";
      return false;
   }

   const ENUM_ORDER_TYPE orderType = isBuy ? ORDER_TYPE_BUY : ORDER_TYPE_SELL;
   double lossForOneLot = 0.0;
   if(!OrderCalcProfit(orderType, symbol, 1.0, entryPrice, stopLoss, lossForOneLot) ||
      !MathIsValidNumber(lossForOneLot) || MathAbs(lossForOneLot) <= 0.0)
   {
      reason = "Broker profit calculator could not calculate stop-loss risk.";
      return false;
   }

   const double volumeMin = SymbolInfoDouble(symbol, SYMBOL_VOLUME_MIN);
   const double volumeMax = SymbolInfoDouble(symbol, SYMBOL_VOLUME_MAX);
   const double volumeStep = SymbolInfoDouble(symbol, SYMBOL_VOLUME_STEP);
   if(volumeMin <= 0.0 || volumeMax < volumeMin || volumeStep <= 0.0)
   {
      reason = "Broker volume limits are invalid.";
      return false;
   }

   const double rawLots = maxRiskMoney / MathAbs(lossForOneLot);
   double lots = MathFloor((rawLots + 0.0000000001) / volumeStep) * volumeStep;
   lots = NormalizeDouble(MathMin(lots, volumeMax), VolumePrecision(volumeStep));
   if(lots < volumeMin)
   {
      reason = "Minimum broker lot would exceed the 0.5% risk ceiling.";
      return false;
   }

   double actualStopLossPnl = 0.0;
   if(!OrderCalcProfit(orderType, symbol, lots, entryPrice, stopLoss, actualStopLossPnl))
   {
      reason = "Could not verify final lot-size risk with broker calculation.";
      return false;
   }
   const double actualRisk = MathAbs(actualStopLossPnl);
   if(actualRisk > maxRiskMoney + 0.01)
   {
      reason = "Calculated volume exceeds the 0.5% maximum risk.";
      return false;
   }

   double requiredMargin = 0.0;
   if(!OrderCalcMargin(orderType, symbol, lots, entryPrice, requiredMargin) ||
      requiredMargin <= 0.0 ||
      requiredMargin > AccountInfoDouble(ACCOUNT_MARGIN_FREE))
   {
      reason = "Insufficient free margin or broker margin calculation failed.";
      return false;
   }

   safeLots = lots;
   reason = StringFormat("PASS: %.2f lots; estimated stop risk %.2f (%.2f%% equity); daily drawdown %.2f%%.",
                         safeLots, actualRisk, actualRisk / equity * 100.0, dailyLossPct);
   return true;
}

// Converts a price to the broker's tradable tick grid.
double AlignPriceToTick(const string symbol, const double price)
{
   const double tickSize = SymbolInfoDouble(symbol, SYMBOL_TRADE_TICK_SIZE);
   const int digits = (int)SymbolInfoInteger(symbol, SYMBOL_DIGITS);
   if(tickSize <= 0.0) return NormalizeDouble(price, digits);
   return NormalizeDouble(MathRound(price / tickSize) * tickSize, digits);
}

// Command preflight uses the CURRENT executable quote, not the signal's old
// reference price. This is the single terminal-side gate future command
// delivery must call immediately before any attempted order placement.
bool ValidateOpenCommand(const string symbol,
                         const bool isBuy,
                         const double requestedStopLoss,
                         const double requestedTakeProfit,
                         double &safeLots,
                         double &currentEntry,
                         double &validatedStopLoss,
                         double &validatedTakeProfit,
                         string &reason)
{
   safeLots = 0.0;
   currentEntry = 0.0;
   validatedStopLoss = 0.0;
   validatedTakeProfit = 0.0;
   reason = "";

   if(!IsDemoTradingAccount(reason)) return false;
   if(!SymbolSelect(symbol, true))
   {
      reason = "Broker symbol is not available in Market Watch.";
      return false;
   }

   MqlTick tick;
   if(!SymbolInfoTick(symbol, tick) || tick.ask <= 0.0 || tick.bid <= 0.0)
   {
      reason = "A current broker bid/ask quote is unavailable.";
      return false;
   }

   currentEntry = isBuy ? tick.ask : tick.bid;
   validatedStopLoss = AlignPriceToTick(symbol, requestedStopLoss);
   validatedTakeProfit = AlignPriceToTick(symbol, requestedTakeProfit);

   if(isBuy ? !(validatedStopLoss < currentEntry && validatedTakeProfit > currentEntry)
            : !(validatedStopLoss > currentEntry && validatedTakeProfit < currentEntry))
   {
      reason = "Signal is stale: stop loss or take profit is no longer valid at the current market price.";
      return false;
   }

   const double point = SymbolInfoDouble(symbol, SYMBOL_POINT);
   const long stopsLevel = SymbolInfoInteger(symbol, SYMBOL_TRADE_STOPS_LEVEL);
   const double minimumDistance = (double)stopsLevel * point;
   if(point <= 0.0 ||
      MathAbs(currentEntry - validatedStopLoss) < minimumDistance ||
      MathAbs(validatedTakeProfit - currentEntry) < minimumDistance)
   {
      reason = "Stop loss or take profit violates the broker's minimum stop distance.";
      return false;
   }

   return CalculateSafeDemoVolume(symbol, isBuy, currentEntry,
                                  validatedStopLoss, validatedTakeProfit,
                                  safeLots, reason);
}

// Preflight only. A true return means the safety checks passed; it NEVER
// means an order was sent. There is no OrderSend/CTrade call in this EA.
bool ProcessOpenMarketCommand(const string commandId,
                              const string symbol,
                              const bool isBuy,
                              const double stopLoss,
                              const double takeProfit,
                              string &resultReason)
{
   double lots = 0.0;
   double entry = 0.0;
   double safeSL = 0.0;
   double safeTP = 0.0;
   string reason = "";

   if(!ValidateOpenCommand(symbol, isBuy, stopLoss, takeProfit,
                           lots, entry, safeSL, safeTP, reason))
   {
      resultReason = reason;
      PrintFormat("YUJAY Nexus: Command %s BLOCKED by terminal risk gate: %s",
                  commandId, reason);
      return false;
   }

   resultReason = reason + " Order submission remains LOCKED; no trade was placed.";
   PrintFormat("YUJAY Nexus: Command %s PASSED terminal preflight only. %s",
               commandId, reason);
   Print("YUJAY Nexus: Order submission remains LOCKED. No trade was placed.");
   return true;
}

// Polls one demo command for preflight only. The server records the result as
// rejected/preview-only even when checks pass, because execution is disabled.
void PollPreflightCommand()
{
   if(g_deviceToken == "") return;

   string response = "";
   int status = 0;
   if(!GetJson("/api/mt5/commands/preflight-next", g_deviceToken, response, status))
   {
      if(status == 401)
      {
         g_deviceToken = "";
         Print("YUJAY Nexus: Preflight poll session rejected. Pair this terminal again.");
      }
      else if(status != 423 && status != 429)
      {
         PrintFormat("YUJAY Nexus: Preflight poll failed. HTTP %d. Response: %s", status, response);
      }
      return;
   }

   string commandId = ExtractJsonString(response, "id");
   if(commandId == "") return; // No pending command.
   string commandType = ExtractJsonString(response, "commandType");
   string symbol = ExtractJsonString(response, "symbol");
   string direction = ExtractJsonString(response, "direction");
   double stopLoss = 0.0;
   double takeProfit = 0.0;
   bool fieldsValid = (commandType == "open_market" && symbol != "" &&
                       (direction == "BUY" || direction == "SELL") &&
                       ExtractJsonNumber(response, "stopLoss", stopLoss) &&
                       ExtractJsonNumber(response, "takeProfit", takeProfit));

   bool preflightPassed = false;
   string reason = "Command payload is incomplete or unsupported; no order was sent.";
   if(fieldsValid)
      preflightPassed = ProcessOpenMarketCommand(commandId, symbol,
                                                  direction == "BUY",
                                                  stopLoss, takeProfit,
                                                  reason);
   else
      PrintFormat("YUJAY Nexus: Command %s rejected by preflight parser. No order was sent.", commandId);

   string ackPayload = "{"
      + "\"commandId\":\"" + JsonEscape(commandId) + "\","
      + "\"preflightPassed\":" + (preflightPassed ? "true" : "false") + ","
      + "\"reason\":\"" + JsonEscape(reason) + "\""
      + "}";
   string ackResponse = "";
   int ackStatus = 0;
   if(!PostJson("/api/mt5/commands/preflight-ack", ackPayload,
                g_deviceToken, ackResponse, ackStatus))
   {
      PrintFormat("YUJAY Nexus: Preflight acknowledgement failed. HTTP %d. Response: %s", ackStatus, ackResponse);
      if(ackStatus == 401) g_deviceToken = "";
      return;
   }
   PrintFormat("YUJAY Nexus: Preflight result recorded for command %s. Passed: %s. Execution remains disabled.",
               commandId, preflightPassed ? "YES" : "NO");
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
   bool heartbeatOk = SendHeartbeat();
   SendClosedDeals();
   if(heartbeatOk) PollPreflightCommand();
}

void OnTick()
{
   // Intentionally empty. This connector reports account data only.
}
//+------------------------------------------------------------------+
