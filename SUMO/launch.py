import webbrowser
import time
import threading

def open_browser():
    time.sleep(2)
    webbrowser.open('http://localhost:5000')
    print("\n" + "="*70)
    print("Dashboard opened in browser!")
    print("="*70)
    print("\nControls:")
    print("  1. Click 'Start SUMO Simulation' - Real traffic with moving vehicles")
    print("  2. Click 'Demo Mode' - Fake production data for demonstration")
    print("  3. Watch real-time graphs and moving vehicles!")
    print("\nPress Ctrl+C to stop the server")
    print("="*70)

if __name__ == '__main__':
    threading.Thread(target=open_browser, daemon=True).start()
    
    from app import app
    app.run(debug=False, port=5000, threaded=True)
