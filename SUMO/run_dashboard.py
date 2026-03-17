import webbrowser
import time
import threading
from app import app

def open_browser():
    time.sleep(2)
    webbrowser.open('http://localhost:5000')

if __name__ == '__main__':
    print("=" * 60)
    print("SMART CITY TRAFFIC OPTIMIZATION DASHBOARD")
    print("=" * 60)
    print("\nStarting Flask server...")
    print("Dashboard will open at: http://localhost:5000")
    print("\nPress Ctrl+C to stop the server")
    print("=" * 60)
    
    threading.Thread(target=open_browser, daemon=True).start()
    app.run(debug=False, port=5000)
