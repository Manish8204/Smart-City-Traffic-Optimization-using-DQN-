from traffic_env import TrafficEnv
from dqn_agent import DQNAgent
import traci, numpy as np
env=TrafficEnv(horizon=480)
agent=DQNAgent(9,2)
peak=0
try:
    state=env.reset()
    assert state.shape==(9,)
    for n in range(50):
        a=(n//3)%2
        nxt,reward,done,metrics=env.step(a)
        assert traci.trafficlight.getPhase('C')==2*a
        assert nxt[-1]==a
        peak=max(peak,metrics['queue'])
        agent.remember(state,a,reward,nxt,done)
        loss=agent.replay()
        assert np.isfinite(loss)
        state=nxt
        if done:break
    assert done and peak>0 and len(agent.memory)>=32
    print('SUMO passed',env.step_count,'steps. Peak queue',peak,'Replay samples',len(agent.memory))
finally:
    env.close()
