from flask import Flask, render_template, jsonify
from flask_cors import CORS
import json
import os
import threading
import time
import math
from traffic_env import TrafficEnv
from dqn_agent import DQNAgent

app = Flask(__name__)
CORS(app)

current_metrics = {
    "vehicles": 0,
    "avg_waiting": 0,
    "queue": 0,
    "co2": 0,
    "phase": 0,
    "step": 0,
    "vehicle_positions": []
}

simulation_running = False
demo_mode = False
demo_thread = None

def run_simulation():
    global current_metrics, simulation_running
    
    env = TrafficEnv(gui=False)
    agent = DQNAgent(9, 2)
    
    if os.path.exists("dqn_model.pth"):
        agent.load("dqn_model.pth")
        agent.epsilon = 0
    
    state = env.reset()
    simulation_running = True
    
    while simulation_running:
        action = agent.act(state)
        next_state, reward, done, metrics = env.step(action)
        
        # Get vehicle positions from SUMO
        import traci
        vehicle_positions = []
        if traci.isLoaded():
            for vid in traci.vehicle.getIDList():
                try:
                    x, y = traci.vehicle.getPosition(vid)
                    angle = traci.vehicle.getAngle(vid)
                    speed = traci.vehicle.getSpeed(vid)
                    vehicle_positions.append({
                        "id": vid,
                        "x": x,
                        "y": y,
                        "angle": angle,
                        "speed": speed
                    })
                except:
                    pass
        
        current_metrics.update(metrics)
        current_metrics["phase"] = action
        current_metrics["step"] = env.step_count
        current_metrics["vehicle_positions"] = vehicle_positions
        
        state = next_state
        time.sleep(0.1)
        
        if done:
            state = env.reset()
    
    env.close()

def run_demo_mode():
    global current_metrics, demo_mode
    
    demo_time = 0
    vehicle_id_counter = 0
    demo_vehicles = []
    
    while demo_mode:
        demo_time += 0.1
        
        # Simulate traffic flow
        vehicles_count = int(30 + math.sin(demo_time / 10) * 15 + (hash(str(demo_time)) % 10))
        waiting = max(0, 8 + math.sin(demo_time / 15) * 5 + (hash(str(demo_time * 2)) % 100) / 30)
        queue = int(max(0, 3 + math.sin(demo_time / 12) * 2 + (hash(str(demo_time * 3)) % 3)))
        co2 = vehicles_count * (80 + (hash(str(demo_time * 4)) % 40))
        phase = int(demo_time / 20) % 2
        
        # Generate moving vehicles
        while len(demo_vehicles) < vehicles_count:
            direction = hash(str(vehicle_id_counter)) % 4
            if direction == 0:  # North to South
                x, y, angle = 0, -200, 180
            elif direction == 1:  # South to North
                x, y, angle = 0, 200, 0
            elif direction == 2:  # East to West
                x, y, angle = 200, 0, 270
            else:  # West to East
                x, y, angle = -200, 0, 90
            
            demo_vehicles.append({
                "id": f"demo_{vehicle_id_counter}",
                "x": x,
                "y": y,
                "angle": angle,
                "speed": 10 + (hash(str(vehicle_id_counter)) % 5),
                "direction": direction
            })
            vehicle_id_counter += 1
        
        # Update vehicle positions
        updated_vehicles = []
        for vehicle in demo_vehicles:
            if vehicle["direction"] == 0:  # North to South
                vehicle["y"] += vehicle["speed"] * 0.1
                if vehicle["y"] > 200:
                    continue
            elif vehicle["direction"] == 1:  # South to North
                vehicle["y"] -= vehicle["speed"] * 0.1
                if vehicle["y"] < -200:
                    continue
            elif vehicle["direction"] == 2:  # East to West
                vehicle["x"] -= vehicle["speed"] * 0.1
                if vehicle["x"] < -200:
                    continue
            else:  # West to East
                vehicle["x"] += vehicle["speed"] * 0.1
                if vehicle["x"] > 200:
                    continue
            
            updated_vehicles.append(vehicle)
        
        demo_vehicles = updated_vehicles[:vehicles_count]
        
        current_metrics.update({
            "vehicles": vehicles_count,
            "avg_waiting": waiting,
            "queue": queue,
            "co2": co2,
            "phase": phase,
            "step": int(demo_time * 10),
            "vehicle_positions": demo_vehicles
        })
        
        time.sleep(0.1)

@app.route('/')
def index():
    return render_template('dashboard.html')

@app.route('/api/metrics')
def get_metrics():
    return jsonify(current_metrics)

@app.route('/api/training_results')
def get_training_results():
    if os.path.exists("training_results.json"):
        with open("training_results.json", "r") as f:
            return jsonify(json.load(f))
    return jsonify([])

@app.route('/api/start')
def start_simulation():
    global simulation_running, demo_mode
    demo_mode = False
    if not simulation_running:
        thread = threading.Thread(target=run_simulation, daemon=True)
        thread.start()
        return jsonify({"status": "started", "mode": "live"})
    return jsonify({"status": "already running"})

@app.route('/api/stop')
def stop_simulation():
    global simulation_running, demo_mode
    simulation_running = False
    demo_mode = False
    return jsonify({"status": "stopped"})

@app.route('/api/demo')
def start_demo():
    global demo_mode, simulation_running, demo_thread
    simulation_running = False
    demo_mode = True
    if demo_thread is None or not demo_thread.is_alive():
        demo_thread = threading.Thread(target=run_demo_mode, daemon=True)
        demo_thread.start()
    return jsonify({"status": "demo started", "mode": "demo"})

if __name__ == '__main__':
    print("=" * 70)
    print("SMART CITY TRAFFIC OPTIMIZATION DASHBOARD")
    print("=" * 70)
    print("\nServer starting at: http://localhost:5000")
    print("\nFeatures:")
    print("  - Real-time SUMO simulation with moving vehicles")
    print("  - Demo mode with fake production data")
    print("  - Live graphs and metrics")
    print("\nPress Ctrl+C to stop")
    print("=" * 70)
    app.run(debug=False, port=5000, threaded=True)
