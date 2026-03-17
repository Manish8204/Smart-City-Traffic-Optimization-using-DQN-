# Smart City Traffic Optimization System

## Overview
AI-powered traffic signal control using Deep Reinforcement Learning (DQN) to optimize traffic flow, reduce congestion, and minimize emissions.

## Features
- **Deep Q-Network (DQN)** for intelligent traffic signal control
- **SUMO Integration** for realistic traffic simulation
- **Real-time Dashboard** with live metrics and visualization
- **Performance Analytics** showing training progress
- **Four-way intersection** with dynamic vehicle flow

## Architecture
1. **Traffic Environment** (traffic_env.py) - SUMO wrapper for RL agent
2. **DQN Agent** (dqn_agent.py) - Neural network for decision making
3. **Training** (train.py) - RL training loop
4. **Web Dashboard** (app.py + dashboard.html) - Real-time visualization

## Installation

### Prerequisites
- Python 3.8+
- SUMO traffic simulator
- Set SUMO_HOME environment variable

### Install Dependencies
```bash
pip install -r requirements.txt
```

## Usage

### 1. Train the DQN Agent
```bash
python train.py
```
This trains the agent for 100 episodes and saves the model as `dqn_model.pth`.

### 2. Run the Web Dashboard
```bash
python app.py
```
Open browser: http://localhost:5000

### 3. Control Simulation
- Click "Start Simulation" to begin
- Watch real-time metrics update
- View training performance charts

## Project Structure
```
SUMO/
├── network.net.xml          # Road network definition
├── routes.rou.xml           # Vehicle routes and flows
├── simulation.sumocfg       # SUMO configuration
├── traffic_env.py           # RL environment wrapper
├── dqn_agent.py            # DQN neural network
├── train.py                # Training script
├── app.py                  # Flask web server
├── templates/
│   └── dashboard.html      # Web dashboard
├── requirements.txt        # Python dependencies
└── README.md              # Documentation
```

## Metrics
- **Vehicle Count**: Total vehicles in simulation
- **Avg Waiting Time**: Average time vehicles spend waiting
- **Queue Length**: Number of stopped vehicles
- **CO₂ Emissions**: Environmental impact metric

## How It Works
1. **State**: Queue lengths, waiting times, current signal phase
2. **Action**: Choose North-South green or East-West green
3. **Reward**: Negative of (waiting time + queue length)
4. **Learning**: DQN learns optimal signal timing policy

## Results
The trained agent reduces average waiting time by optimizing signal phases based on real-time traffic conditions.
