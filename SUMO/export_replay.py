"""Reproducible SUMO traces for an interactive browser replay."""
import json
import random
from pathlib import Path
import numpy as np
import torch
import traci
from traffic_env import TrafficEnv
from dqn_agent import DQNAgent

class Recorder(TrafficEnv):
    def __init__(self):
        super().__init__(horizon=480)
        self.frames = []

    def _advance(self, seconds):
        for _ in range(min(self.horizon-self.step_count, seconds)):
            super()._advance(1)
            if self.step_count % 2:
                continue
            phase = traci.trafficlight.getPhase('C')
            cars = []
            for vid in traci.vehicle.getIDList():
                x, y = traci.vehicle.getPosition(vid)
                cars.append([round(x), round(y), int(traci.vehicle.getSpeed(vid) < .1)])
            q = [traci.lane.getLastStepHaltingNumber(lane) for lane in self.lanes]
            self.frames.append([self.step_count, phase, q, cars])

def run():
    random.seed(42)
    np.random.seed(42)
    torch.manual_seed(42)
    torch.set_num_threads(1)
    agent = DQNAgent(9,2)
    env = TrafficEnv(horizon=720)
    try:
        for episode in range(10):
            state = env.reset()
            while True:
                a = env.guard(agent.act(state))
                nxt, reward, done, stats = env.step(a)
                agent.remember(state, a, reward, nxt, done)
                agent.replay()
                state = nxt
                if done:
                    break
            agent.update_target_model()
    finally:
        env.close()
    agent.epsilon = 0
    result = {}
    for policy in ['fixed', 'dqn']:
        env = Recorder()
        try:
            state = env.reset()
            for i in range(48):
                action = (i//3)%2 if policy == 'fixed' else env.guard(agent.act(state))
                state, _, done, _ = env.step(action)
                if done:
                    break
            result[policy] = env.frames
            queues = [sum(f[2]) for f in env.frames]
            assert len(queues)==240
            print(policy, 'mean queue', np.mean(queues), 'peak', max(queues))
        finally:
            env.close()
    Path('replay.json').write_text(json.dumps(result,separators=(',',':')))

if __name__ == '__main__':
    run()
