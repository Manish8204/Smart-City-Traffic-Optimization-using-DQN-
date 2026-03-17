# SMART CITY TRAFFIC OPTIMIZATION SYSTEM
## Deep Reinforcement Learning (DQN) for Intelligent Traffic Signal Control

---

## PROJECT OVERVIEW

This is a complete AI-powered traffic management system that uses Deep Q-Network (DQN) reinforcement learning to optimize traffic signal control at intersections. The system reduces congestion, minimizes vehicle waiting time, and lowers carbon emissions through intelligent, adaptive signal timing.

---

## KEY FEATURES

### 1. **Deep Reinforcement Learning**
- DQN neural network with 4,930 parameters
- Experience replay memory (2,000 transitions)
- Epsilon-greedy exploration strategy
- Target network for stable learning

### 2. **SUMO Traffic Simulation**
- Realistic 2x2 grid network with 4 intersections
- Dynamic vehicle flow (8 different routes)
- Real-time traffic metrics collection
- TraCI interface for Python control

### 3. **Real-Time Web Dashboard**
- Animated four-way intersection visualization
- Live traffic signal status
- Real-time metrics (vehicles, waiting time, queue, CO₂)
- Training performance charts
- Responsive design with Chart.js

### 4. **Performance Metrics**
- Vehicle count tracking
- Average waiting time calculation
- Queue length monitoring
- CO₂ emission measurement

---

## SYSTEM ARCHITECTURE

```
┌─────────────────────────────────────────────────────────┐
│                   WEB DASHBOARD                         │
│         (HTML/CSS/JavaScript + Chart.js)                │
│  - Intersection Animation                               │
│  - Live Metrics Display                                 │
│  - Training Charts                                      │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│              FLASK WEB SERVER (app.py)                  │
│  - REST API Endpoints                                   │
│  - Simulation Control                                   │
│  - Data Aggregation                                     │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│           DQN AGENT (dqn_agent.py)                      │
│  - Neural Network (64-64-2 architecture)                │
│  - Experience Replay                                    │
│  - Q-Learning Algorithm                                 │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│      TRAFFIC ENVIRONMENT (traffic_env.py)               │
│  - State Representation                                 │
│  - Reward Calculation                                   │
│  - TraCI Interface                                      │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│         SUMO SIMULATOR (network + routes)               │
│  - 2x2 Grid Network                                     │
│  - 8 Traffic Routes                                     │
│  - Vehicle Dynamics                                     │
└─────────────────────────────────────────────────────────┘
```

---

## FILE STRUCTURE

```
SUMO/
├── network.net.xml          # SUMO road network (2x2 grid)
├── routes.rou.xml           # Vehicle routes and flows
├── simulation.sumocfg       # SUMO configuration file
├── traffic_env.py           # RL environment wrapper
├── dqn_agent.py            # Deep Q-Network implementation
├── train.py                # Training script
├── app.py                  # Flask web server
├── demo.py                 # System test script
├── templates/
│   └── dashboard.html      # Web dashboard UI
├── requirements.txt        # Python dependencies
└── README.md              # Documentation
```

---

## HOW IT WORKS

### 1. **State Representation** (9 dimensions)
- Queue length on 4 lanes (vehicles stopped)
- Waiting time on 4 lanes (normalized)
- Current signal phase (0 or 1)

### 2. **Action Space** (2 actions)
- Action 0: North-South green signal
- Action 1: East-West green signal

### 3. **Reward Function**
```
Reward = -(total_waiting_time + queue_length × 10)
```
- Negative reward encourages minimizing waiting time and queues
- Agent learns to optimize traffic flow

### 4. **Learning Process**
1. Agent observes current traffic state
2. Chooses action (signal phase) using ε-greedy policy
3. Environment executes action and returns reward
4. Agent stores experience in replay memory
5. Agent samples random batch and updates Q-network
6. Process repeats for multiple episodes

---

## INSTALLATION & SETUP

### Prerequisites
```bash
# 1. Install SUMO
Download from: https://www.eclipse.org/sumo/

# 2. Set environment variable
SUMO_HOME = C:\Program Files (x86)\Eclipse\Sumo

# 3. Add to PATH
C:\Program Files (x86)\Eclipse\Sumo\bin
```

### Install Python Dependencies
```bash
pip install torch numpy flask flask-cors
```

---

## USAGE GUIDE

### Step 1: Test the System
```bash
python demo.py
```
Expected output:
- Environment initialized ✓
- DQN Agent created ✓
- Simulation test passed ✓

### Step 2: Train the DQN Agent
```bash
python train.py
```
This will:
- Run 100 training episodes
- Save model as `dqn_model.pth`
- Generate `training_results.json`
- Display progress in console

Training output example:
```
Episode 0/100 | Reward: -1250.45 | Waiting: 15.32 | Epsilon: 0.995
Episode 10/100 | Reward: -980.23 | Waiting: 12.45 | Epsilon: 0.905
Episode 50/100 | Reward: -650.12 | Waiting: 8.76 | Epsilon: 0.605
Episode 99/100 | Reward: -420.34 | Waiting: 5.23 | Epsilon: 0.366
```

### Step 3: Run Web Dashboard
```bash
python app.py
```
Then open browser: **http://localhost:5000**

### Step 4: Control Simulation
1. Click "Start Simulation" button
2. Watch real-time metrics update
3. View training performance charts
4. Click "Stop Simulation" to pause

---

## WEB DASHBOARD FEATURES

### Real-Time Visualization
- **Intersection Animation**: Animated 4-way intersection with color-coded signals
- **Signal Status**: Green/Red lights for North, South, East, West
- **Phase Display**: Current signal phase (N-S Green or E-W Green)

### Live Metrics Panel
- 🚗 **Vehicle Count**: Total vehicles in simulation
- ⏱️ **Avg Waiting Time**: Average time vehicles spend waiting (seconds)
- 🚦 **Queue Length**: Number of stopped vehicles
- 🌍 **CO₂ Emissions**: Environmental impact (grams)
- ⏰ **Simulation Step**: Current time step

### Performance Charts
- **Reward vs Episodes**: Shows learning progress
- **Waiting Time vs Episodes**: Shows traffic optimization

---

## TECHNICAL SPECIFICATIONS

### DQN Neural Network
```
Input Layer:  9 neurons (state features)
Hidden Layer 1: 64 neurons (ReLU activation)
Hidden Layer 2: 64 neurons (ReLU activation)
Output Layer: 2 neurons (Q-values for actions)
Total Parameters: 4,930
```

### Hyperparameters
- Learning Rate: 0.001
- Discount Factor (γ): 0.95
- Epsilon Start: 1.0
- Epsilon Min: 0.01
- Epsilon Decay: 0.995
- Batch Size: 32
- Memory Size: 2,000
- Target Update Frequency: Every 10 episodes

### Traffic Parameters
- Min Green Time: 10 seconds
- Yellow Time: 3 seconds
- Simulation Duration: 3,600 seconds (1 hour)
- Vehicle Flow Probability: 0.12 per route

---

## RESULTS & PERFORMANCE

### Expected Improvements
- **Waiting Time**: 30-40% reduction after training
- **Queue Length**: 25-35% reduction
- **Throughput**: 15-20% increase in vehicles processed
- **CO₂ Emissions**: 20-30% reduction

### Learning Curve
- Episodes 0-20: Exploration phase (high epsilon)
- Episodes 20-60: Learning phase (decreasing epsilon)
- Episodes 60-100: Exploitation phase (optimized policy)

---

## API ENDPOINTS

### GET /
Returns the web dashboard HTML

### GET /api/metrics
Returns current simulation metrics:
```json
{
  "vehicles": 45,
  "avg_waiting": 8.5,
  "queue": 3,
  "co2": 1250.5,
  "phase": 0,
  "step": 1500
}
```

### GET /api/training_results
Returns training history:
```json
[
  {
    "episode": 0,
    "reward": -1250.45,
    "epsilon": 0.995,
    "vehicles": 42.3,
    "avg_waiting": 15.32,
    "queue": 5.2,
    "co2": 2100.5
  },
  ...
]
```

### GET /api/start
Starts the simulation

### GET /api/stop
Stops the simulation

---

## TROUBLESHOOTING

### Issue: "SUMO not found"
**Solution**: Set SUMO_HOME environment variable and add bin folder to PATH

### Issue: "Module not found"
**Solution**: Run `pip install -r requirements.txt`

### Issue: "Connection closed by SUMO"
**Solution**: Check network.net.xml and routes.rou.xml are valid

### Issue: "Port 5000 already in use"
**Solution**: Change port in app.py: `app.run(port=5001)`

---

## FUTURE ENHANCEMENTS

1. **Multi-Intersection Control**: Coordinate multiple traffic lights
2. **Advanced DQN Variants**: Implement Double DQN, Dueling DQN
3. **Real-World Data**: Train on actual traffic patterns
4. **Emergency Vehicle Priority**: Add priority routing
5. **Pedestrian Crossings**: Include pedestrian signals
6. **Weather Conditions**: Simulate different weather impacts
7. **Mobile App**: Create mobile dashboard
8. **Cloud Deployment**: Deploy on AWS/Azure

---

## RESEARCH APPLICATIONS

This system demonstrates:
- **Reinforcement Learning** in real-world scenarios
- **Smart City Infrastructure** optimization
- **Sustainable Transportation** through emission reduction
- **AI-Driven Decision Making** for urban planning
- **Real-Time Adaptive Systems** for traffic management

---

## CREDITS & REFERENCES

- **SUMO**: Eclipse SUMO Traffic Simulator
- **PyTorch**: Deep learning framework
- **Flask**: Web framework
- **Chart.js**: Data visualization library
- **TraCI**: Traffic Control Interface

---

## LICENSE

This project is for educational and research purposes.

---

## CONTACT & SUPPORT

For questions or issues, refer to:
- SUMO Documentation: https://sumo.dlr.de/docs/
- PyTorch Documentation: https://pytorch.org/docs/
- Flask Documentation: https://flask.palletsprojects.com/

---

**Project Status**: ✅ FULLY OPERATIONAL

**Last Updated**: 2026-03-05

**Version**: 1.0.0
