"""
Quick Demo Script - Tests the system without full training
"""
import sys
from traffic_env import TrafficEnv
from dqn_agent import DQNAgent

print("=" * 60)
print("SMART CITY TRAFFIC OPTIMIZATION SYSTEM")
print("Deep Reinforcement Learning (DQN) Demo")
print("=" * 60)

# Test environment
print("[1/3] Testing Traffic Environment...")
try:
    env = TrafficEnv(gui=False)
    state = env.reset()
    print(f"OK Environment initialized | State size: {len(state)}")
    env.close()
except Exception as e:
    print(f"ERROR: {e}")
    sys.exit(1)

# Test DQN agent
print("\n[2/3] Testing DQN Agent...")
try:
    agent = DQNAgent(state_size=9, action_size=2)
    print(f"OK Agent created | Epsilon: {agent.epsilon}")
    print(f"OK Neural Network: {sum(p.numel() for p in agent.model.parameters())} parameters")
except Exception as e:
    print(f"ERROR: {e}")
    sys.exit(1)

# Quick simulation test
print("\n[3/3] Running Quick Simulation Test...")
try:
    env = TrafficEnv(gui=False)
    state = env.reset()
    
    for step in range(5):
        action = agent.act(state)
        next_state, reward, done, metrics = env.step(action)
        print(f"  Step {step+1}: Vehicles={metrics['vehicles']}, Queue={metrics['queue']}, Reward={reward:.1f}")
        state = next_state
        if done:
            break
    
    env.close()
    print("OK Simulation test passed!")
except Exception as e:
    print(f"ERROR: {e}")
    env.close()
    sys.exit(1)

print("\n" + "=" * 60)
print("SYSTEM READY!")
print("=" * 60)
print("\nNext Steps:")
print("1. Train the agent:     python train.py")
print("2. Run web dashboard:   python app.py")
print("3. Open browser:        http://localhost:5000")
print("\nFor quick training (10 episodes):")
print("   python train.py  (edit episodes=10 in train.py)")
print("=" * 60)
