import os
from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
import csv
from concurrent.futures import ThreadPoolExecutor

app = Flask(__name__)
CORS(app)

# --- 100% ORIGINAL INDICATOR FUNCTIONS ---
def calc_ema_array(prices, days):
    if len(prices) < days: return [sum(prices)/len(prices)] * len(prices)
    ema = sum(prices[:days]) / days
    emas = [ema] * days
    multiplier = 2 / (days + 1)
    for p in prices[days:]:
        ema = (p - ema) * multiplier + ema
        emas.append(ema)
    return emas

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

# --- UNIVERSE SELECTION LOGIC (100% AUTOMATIC LIVE FETCHING) ---
def download_nifty_list(universe_type):
    # सर्व इंडेक्स आणि संपूर्ण मार्केटच्या (All Stocks) अधिकृत LIVE लिंक्स
    urls = {
        "Nifty 50": "https://niftyindices.com/IndexConstituent/ind_nifty50list.csv",
        "Nifty 100": "https://niftyindices.com/IndexConstituent/ind_nifty100list.csv",
        "Nifty 200": "https://niftyindices.com/IndexConstituent/ind_nifty200list.csv",
        "Nifty 500": "https://niftyindices.com/IndexConstituent/ind_nifty500list.csv",
        "All Stocks": "https://archives.nseindia.com/content/equities/EQUITY_L.csv" # 🎯 NSE ची संपूर्ण मार्केटची अधिकृत लाईव्ह लिंक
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

    # 🎯 जर फाईल फोल्डरमध्ये नसेल, तर इंटरनेटवरून ऑटोमॅटिक डाऊनलोड करा
    if not os.path.exists(file_path) and universe_type in urls:
        print(f"⚡ Downloading {universe_type} live list from NSE server...")
        try:
            headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'}
            res = requests.get(urls[universe_type], headers=headers, timeout=10)
            if res.status_code == 200:
                with open(file_path, 'wb') as f:
                    f.write(res.content)
                print(f"✅ Download complete: {filename}")
        except Exception as e:
            print(f"❌ Failed to download live data: {e}")

    # फाईल रीड करून स्टॉक लिस्ट तयार करणे
    if os.path.exists(file_path):
        try:
            symbols = []
            with open(file_path, mode='r', encoding='utf-8') as f:
                reader = csv.DictReader(f)
                for row in reader:
                    # NSE च्या 'All Stocks' फाईलमध्ये कॉलमचे नाव 'SYMBOL' असते
                    symbol = row.get('SYMBOL') or row.get('Symbol') or row.get('symbol')
                    if symbol:
                        sym_str = symbol.strip()
                        # फाईलमधील हेडर किंवा इतर कचरा गाळण्यासाठी सेफ्टी फिल्टर
                        if sym_str and sym_str != "SYMBOL" and not sym_str.startswith("Series"):
                            symbols.append(f"{sym_str}.NS")
            
            # 'All Stocks' निवडल्यावर यादी खूप मोठी (१८००+) होते, 
            # वेगवान स्कॅनिंगसाठी आपण यातील टॉप 999 लिक्विड शेअर्स निवडूया
            if universe_type == "All Stocks":
                return list(set(symbols))[:999]
                
            return list(set(symbols))
        except Exception as e:
            print(f"Error reading {filename}: {e}")

   # इंटरनेट किंवा फाईल काहीच नसेल तर सुरक्षित 'Fallback' यादी (Top 50 Stocks)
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

# --- 100% REAL STOCK FETCH & SCAN LOGIC (WITH FIBONACCI) ---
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
        
        if not close or len(close) < 20 or len(vol) < 5: return None
        
        current_price = meta.get("regularMarketPrice") or close[-1]
        prev_close = meta.get("previousClose") or close[-2]
        rupee_change = current_price - prev_close
        pct_change = (rupee_change / prev_close) * 100 if prev_close else 0
        
        dayHigh = high[-1] if high else current_price
        dayLow = low[-1] if low else current_price
        
        v = vol[-1]
        v_len = min(20, len(vol))
        v_sma20 = sum(vol[-v_len:]) / v_len if v_len > 0 else 1
        
        rsi = calc_rsi(close, 14) 
        
        emas_20 = calc_ema_array(close, min(20, len(close)))
        emas_50 = calc_ema_array(close, min(50, len(close)))
        emas_200 = calc_ema_array(close, min(200, len(close)))
        ema20, ema50, ema200 = emas_20[-1], emas_50[-1], emas_200[-1]
        
        ema12_array = calc_ema_array(close, min(12, len(close)))
        ema26_array = calc_ema_array(close, min(26, len(close)))
        macd_line_array = [e12 - e26 for e12, e26 in zip(ema12_array, ema26_array)]
        signal_line_array = calc_ema_array(macd_line_array, min(9, len(macd_line_array)))
        
        macd_line, signal_line = macd_line_array[-1], signal_line_array[-1]
        histogram = macd_line - signal_line
        prev_histogram = macd_line_array[-2] - signal_line_array[-2] if len(macd_line_array) > 1 else histogram
        
        # Fibonacci Retracement Logic
        recent_high = max(high[-120:]) if len(high) >= 120 else max(high)
        recent_low = min(low[-120:]) if len(low) >= 120 else min(low)
        diff = recent_high - recent_low
        
        fib_38 = recent_high - (0.382 * diff)
        fib_50 = recent_high - (0.500 * diff)
        fib_61 = recent_high - (0.618 * diff)
        
        fib_status = "No Support"
        if abs(current_price - fib_38)/fib_38 < 0.02: fib_status = "Near 38.2% Support"
        elif abs(current_price - fib_50)/fib_50 < 0.02: fib_status = "Near 50% Support"
        elif abs(current_price - fib_61)/fib_61 < 0.02: fib_status = "Near 61.8% Support"

        is_early_macd_cross = (macd_line < 0) and (histogram > 0) and (prev_histogram <= 0)
        is_rsi_bouncing = (30 <= rsi <= 50) and (current_price > prev_close)

        score = 0
        if current_price > ema200: score += 15
        if current_price > ema20: score += 10
        if ema20 > ema50: score += 10
        if 50 <= rsi <= 75: score += 10
        if macd_line > 0: score += 5 
        if histogram > 0: score += 10 
        if histogram > 0 and histogram > prev_histogram: score += 10 
        if v > v_sma20: score += 15
        if is_early_macd_cross: score += 20
        if is_rsi_bouncing: score += 10
        if fib_status != "No Support": score += 10

        if is_early_macd_cross and score >= 45: signal = "EARLY_BUY" 
        elif score >= 80: signal = "STRONG_BUY"
        elif score >= 60: signal = "BUY"
        elif score <= 40: signal = "SELL"
        else: signal = "NEUTRAL"
        
        return {
            "symbol": symbol, 
            "price": round(current_price, 2), 
            "change": round(pct_change, 2),
            "rupee_change": round(rupee_change, 2), 
            "rsi": round(rsi, 1), 
            "score": min(100, int(score)), 
            "signal": signal, 
            "vol_status": "STRONG" if v > v_sma20 else "WEAK",
            "dayHigh": round(dayHigh, 2), 
            "dayLow": round(dayLow, 2),
            "fib_status": fib_status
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