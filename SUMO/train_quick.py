import json
import os
from traffic_env import TrafficEnv
from dqn_agent import DQNAgent

def train(episodes=5, gui=False):
    env = TrafficEnv(gui=gui)
    state_size = 9
    action_size = 2
    agent = DQNAgent(state_size, action_size)
    
    results = []
    
    print(f"\nStarting Quick Training: {episodes} episodes\n")
    
    for episode in range(episodes):
        state = env.reset()
        total_reward = 0
        metrics_history = []
        
        while True:
            action = agent.act(state)
            next_state, reward, done, metrics = env.step(action)
            agent.remember(state, action, reward, next_state, done)
            
            loss = agent.replay()
            state = next_state
            total_reward += reward
            metrics_history.append(metrics)
            
            if done:
                break
        
        if episode % 2 == 0:
            agent.update_target_model()
        
        avg_metrics = {
            "vehicles": sum(m["vehicles"] for m in metrics_history) / len(metrics_history),
            "avg_waiting": sum(m["avg_waiting"] for m in metrics_history) / len(metrics_history),
            "queue": sum(m["queue"] for m in metrics_history) / len(metrics_history),
            "co2": sum(m["co2"] for m in metrics_history) / len(metrics_history)
        }
        
        results.append({
            "episode": episode,
            "reward": total_reward,
            "epsilon": agent.epsilon,
            **avg_metrics
        })
        
        print(f"Episode {episode+1}/{episodes} | Reward: {total_reward:.2f} | Waiting: {avg_metrics['avg_waiting']:.2f}s | Queue: {avg_metrics['queue']:.1f} | Epsilon: {agent.epsilon:.3f}")
        
        with open("training_results.json", "w") as f:
            json.dump(results, f)
    
    agent.save("dqn_model.pth")
    env.close()
    print("\n✓ Training complete! Model saved as dqn_model.pth")
    print("✓ Results saved as training_results.json")

if __name__ == "__main__":
    train(episodes=5, gui=False)
