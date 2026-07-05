import os
from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
import csv
from concurrent.futures import ThreadPoolExecutor

app = Flask(__name__)
CORS(app)

# --- RSI + ADX INDICATOR FUNCTIONS ---
def calc_rsi(prices, periods=14):
    if len(prices) < periods + 1: return 50
    gains = [max(0, prices[i] - prices[i-1]) for i in range(1, periods + 1)]
    losses = [max(0, prices[i-1] - prices[i]) for i in range(1, periods + 1)]
    avg_gain = sum(gains) / periods
    avg_loss = sum(losses) / periods
    for i in range(periods + 1, len(prices)):
        change = prices[i] - prices[i-1]
        avg_gain = (avg_gain * (periods - 1) + max(0, change)) / periods
        avg_loss = (avg_loss * (periods - 1) + max(0, -change)) / periods
    if avg_loss == 0: return 100
    rs = avg_gain / avg_loss
    return 100 - (100 / (1 + rs))

def calc_sma(values, period=44):
    if len(values) < period:
        return sum(values) / len(values) if values else 50
    return sum(values[-period:]) / period

def calc_adx(high, low, close, period=20):
    if len(close) < period + 1: return 0
    tr_list, plus_dm_list, minus_dm_list = [], [], []
    for i in range(1, len(close)):
        tr = max(high[i] - low[i], abs(high[i] - close[i-1]), abs(low[i] - close[i-1]))
        tr_list.append(tr)
        up_move = high[i] - high[i-1]
        down_move = low[i-1] - low[i]
        plus_dm = up_move if (up_move > down_move and up_move > 0) else 0
        minus_dm = down_move if (down_move > up_move and down_move > 0) else 0
        plus_dm_list.append(plus_dm)
        minus_dm_list.append(minus_dm)
    atr = sum(tr_list[:period]) / period
    plus_dm_smooth = sum(plus_dm_list[:period]) / period
    minus_dm_smooth = sum(minus_dm_list[:period]) / period
    for i in range(period, len(tr_list)):
        atr = (atr * (period - 1) + tr_list[i]) / period
        plus_dm_smooth = (plus_dm_smooth * (period - 1) + plus_dm_list[i]) / period
        minus_dm_smooth = (minus_dm_smooth * (period - 1) + minus_dm_list[i]) / period
    if atr == 0: return 0
    plus_di = (plus_dm_smooth / atr) * 100
    minus_di = (minus_dm_smooth / atr) * 100
    dx = abs(plus_di - minus_di) / (plus_di + minus_di) * 100 if (plus_di + minus_di) != 0 else 0
    adx_values = [dx] * period
    return sum(adx_values[-period:]) / period

# --- FETCH WEEKLY/MONTHLY RSI ---
def fetch_multi_tf_rsi(symbol):
    result = {"weekly_rsi": None, "weekly_sma44": None, "monthly_rsi": None, "monthly_sma44": None}
    try:
        url_w = f"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}?interval=1wk&range=5y"
        res_w = requests.get(url_w, headers={'User-Agent': 'Mozilla/5.0'}, timeout=8)
        data_w = res_w.json()
        if "chart" in data_w and data_w["chart"]["result"]:
            close_w = [p for p in data_w["chart"]["result"][0]["indicators"]["quote"][0].get("close", []) if p is not None]
            if len(close_w) >= 60:
                rsi_vals = [calc_rsi(close_w[i-59:i+1], 14) for i in range(59, len(close_w)) if len(close_w[i-59:i+1]) >= 15]
                result["weekly_rsi"] = round(rsi_vals[-1], 1) if rsi_vals else round(calc_rsi(close_w, 14), 1)
                result["weekly_sma44"] = round(calc_sma(rsi_vals, 44), 1) if rsi_vals else result["weekly_rsi"]
    except: pass
    try:
        url_m = f"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}?interval=1mo&range=10y"
        res_m = requests.get(url_m, headers={'User-Agent': 'Mozilla/5.0'}, timeout=8)
        data_m = res_m.json()
        if "chart" in data_m and data_m["chart"]["result"]:
            close_m = [p for p in data_m["chart"]["result"][0]["indicators"]["quote"][0].get("close", []) if p is not None]
            if len(close_m) >= 60:
                rsi_vals = [calc_rsi(close_m[i-59:i+1], 14) for i in range(59, len(close_m)) if len(close_m[i-59:i+1]) >= 15]
                result["monthly_rsi"] = round(rsi_vals[-1], 1) if rsi_vals else round(calc_rsi(close_m, 14), 1)
                result["monthly_sma44"] = round(calc_sma(rsi_vals, 44), 1) if rsi_vals else result["monthly_rsi"]
    except: pass
    return result

# --- UNIVERSE SELECTION LOGIC ---
def download_nifty_list(universe_type):
    urls = {
        "Nifty 50": "https://niftyindices.com/IndexConstituent/ind_nifty50list.csv",
        "Nifty 100": "https://niftyindices.com/IndexConstituent/ind_nifty100list.csv",
        "Nifty 200": "https://niftyindices.com/IndexConstituent/ind_nifty200list.csv",
        "Nifty 500": "https://niftyindices.com/IndexConstituent/ind_nifty500list.csv",
        "All Stocks": "https://archives.nseindia.com/content/equities/EQUITY_L.csv"
    }
    
    filename_map = {
        "Nifty 50": "ind_nifty50list.csv",
        "Nifty 100": "ind_nifty100list.csv",
        "Nifty 200": "ind_nifty200list.csv",
        "Nifty 500": "ind_nifty500list.csv",
        "All Stocks": "ind_all_stocks.csv"
    }
    
    filename = filename_map.get(universe_type)
    if not filename: return ["RELIANCE.NS", "TCS.NS"]

    os.makedirs("data", exist_ok=True)
    file_path = os.path.join("data", filename)

    if not os.path.exists(file_path) and universe_type in urls:
        print(f"⚡ Downloading {universe_type} live list from NSE server...")
        try:
            headers = {'User-Agent': 'Mozilla/5.0'}
            res = requests.get(urls[universe_type], headers=headers, timeout=10)
            if res.status_code == 200:
                with open(file_path, 'wb') as f:
                    f.write(res.content)
                print(f"✅ Download complete: {filename}")
        except Exception as e:
            print(f"❌ Failed to download live data: {e}")

    if os.path.exists(file_path):
        try:
            symbols = []
            with open(file_path, mode='r', encoding='utf-8') as f:
                reader = csv.DictReader(f)
                for row in reader:
                    symbol = row.get('SYMBOL') or row.get('Symbol') or row.get('symbol')
                    if symbol:
                        sym_str = symbol.strip()
                        if sym_str and sym_str != "SYMBOL" and not sym_str.startswith("Series"):
                            symbols.append(f"{sym_str}.NS")
            if universe_type == "All Stocks":
                return list(set(symbols))[:999]
            return list(set(symbols))
        except Exception as e:
            print(f"Error reading {filename}: {e}")

    return [
        "RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "INFY.NS", "ICICIBANK.NS", 
        "SBIN.NS", "BHARTIARTL.NS", "LT.NS", "ITC.NS", "NTPC.NS",
        "HINDUNILVR.NS", "AXISBANK.NS", "BAJFINANCE.NS", "KOTAKBANK.NS", "TITAN.NS",
        "ADANIENT.NS", "MARUTI.NS", "SUNPHARMA.NS", "ULTRACEMCO.NS", "ASIANPAINT.NS",
        "ONGC.NS", "JSWSTEEL.NS", "POWERGRID.NS", "M&M.NS", "TATASTEEL.NS",
        "COALINDIA.NS", "HCLTECH.NS", "HINDALCO.NS", "GRASIM.NS", "EICHERMOT.NS",
        "NESTLEIND.NS", "TECHM.NS", "CIPLA.NS", "ADANIPORTS.NS", "BRITANNIA.NS",
        "BPCL.NS", "BAJAJFINSV.NS", "APOLLOHOSP.NS", "HEROMOTOCO.NS", "DIVISLAB.NS",
        "TATACONSUM.NS", "WIPRO.NS", "TATAMOTORS.NS", "DRREDDY.NS", "INDUSINDBK.NS",
        "BAJAJ-AUTO.NS", "LTIM.NS", "JIOFIN.NS", "TRENT.NS", "HAL.NS"
    ]

# --- RSI MULTI-TF + ADX STRATEGY ---
def fetch_single_stock(symbol, interval, range_val):
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}?interval={interval}&range={range_val}"
    try:
        res = requests.get(url, headers={'User-Agent': 'Mozilla/5.0'}, timeout=8)
        res_json = res.json()
        if "chart" not in res_json or not res_json["chart"]["result"]: return None
        
        data = res_json["chart"]["result"][0]
        meta = data.get("meta", {})
        quote = data["indicators"]["quote"][0]
        
        close = [p for p in quote.get("close", []) if p is not None]
        high = [h for h in quote.get("high", []) if h is not None]
        low = [l for l in quote.get("low", []) if l is not None]
        vol = [v for v in quote.get("volume", []) if v is not None]
        
        if not close or len(close) < 60 or len(vol) < 5: return None
        
        current_price = meta.get("regularMarketPrice") or close[-1]
        prev_close = meta.get("previousClose") or close[-2]
        rupee_change = current_price - prev_close
        pct_change = (rupee_change / prev_close) * 100 if prev_close else 0
        
        dayHigh = high[-1] if high else current_price
        dayLow = low[-1] if low else current_price
        
        daily_rsi = calc_rsi(close, 14)
        rsi_values_daily = []
        for i in range(59, len(close)):
            segment = close[i-59:i+1]
            if len(segment) >= 15:
                rsi_values_daily.append(calc_rsi(segment, 14))
        daily_sma44 = calc_sma(rsi_values_daily, 44) if rsi_values_daily else daily_rsi
        
        adx = calc_adx(high, low, close, 20)
        
        mtf = fetch_multi_tf_rsi(symbol)
        weekly_rsi = mtf["weekly_rsi"] or daily_rsi
        weekly_sma44 = mtf["weekly_sma44"] or daily_sma44
        monthly_rsi = mtf["monthly_rsi"] or daily_rsi
        monthly_sma44 = mtf["monthly_sma44"] or daily_sma44
        
        signal = "NO_SIGNAL"
        position_size = 0
        
        monthly_bullish = monthly_rsi > monthly_sma44
        weekly_bullish = weekly_rsi > weekly_sma44
        
        if monthly_bullish and weekly_bullish:
            if daily_rsi > daily_sma44 and daily_rsi > 50 and adx > 25:
                signal = "STRONG_BUY"
                position_size = 100
            elif (daily_sma44 - daily_rsi >= 0.5 and daily_sma44 - daily_rsi <= 1.0 
                  and daily_rsi < daily_sma44 and adx > 20):
                signal = "EARLY_BUY"
                position_size = 60
        
        stop_loss = None
        target_1 = None
        target_2 = None
        if position_size > 0:
            sl_period = 14 if position_size == 100 else 10
            sl_low = min(low[-sl_period:]) if len(low) >= sl_period else min(low)
            stop_loss = round(sl_low, 2)
            risk = current_price - stop_loss
            if risk > 0:
                target_1 = round(current_price + (1.5 * risk), 2)
                target_2 = round(current_price + (2.5 * risk), 2)
        
        return {
            "symbol": symbol,
            "price": round(current_price, 2),
            "change": round(pct_change, 2),
            "rupee_change": round(rupee_change, 2),
            "daily_rsi": round(daily_rsi, 1),
            "daily_sma44": round(daily_sma44, 1),
            "weekly_rsi": round(weekly_rsi, 1),
            "weekly_sma44": round(weekly_sma44, 1),
            "monthly_rsi": round(monthly_rsi, 1),
            "monthly_sma44": round(monthly_sma44, 1),
            "adx": round(adx, 1),
            "signal": signal,
            "position_size": position_size,
            "stop_loss": stop_loss,
            "target_1": target_1,
            "target_2": target_2,
            "dayHigh": round(dayHigh, 2),
            "dayLow": round(dayLow, 2)
        }
    except Exception as e:
        return None

# --- API ROUTES ---
@app.route('/api/init-universe', methods=['GET'])
def get_universe():
    universe_type = request.args.get("type", "Nifty 500")
    symbols = download_nifty_list(universe_type)
    return jsonify({"symbols": symbols, "count": len(symbols)})

@app.route('/api/scan-batch', methods=['POST'])
def scan_batch():
    data = request.get_json()
    symbols = data.get("symbols", [])
    timeframe = data.get("timeframe", "1d") 
    
    tf_map = {
        "5m":  {"interval": "5m",  "range": "5d"},
        "15m": {"interval": "15m", "range": "30d"},
        "30m": {"interval": "30m", "range": "60d"},
        "1h":  {"interval": "60m", "range": "730d"},
        "1d":  {"interval": "1d",  "range": "2y"},
        "1wk": {"interval": "1wk", "range": "5y"},
        "1mo": {"interval": "1mo", "range": "10y"}
    }
    params = tf_map.get(timeframe, tf_map["1d"])

    with ThreadPoolExecutor(max_workers=50) as executor:
        results = [r for r in executor.map(lambda s: fetch_single_stock(s, params["interval"], params["range"]), symbols) if r]
    
    return jsonify({"results": results})

if __name__ == '__main__':
    app.run(port=5000, debug=True)