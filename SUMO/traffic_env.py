import traci
import numpy as np

class TrafficEnv:
    def __init__(self, gui=False):
        self.gui = gui
        self.tl_id = "A0"  # Main intersection
        self.current_phase = 0
        self.min_green = 10
        self.yellow_time = 3
        self.step_count = 0
        
    def start(self):
        cmd = ["sumo-gui" if self.gui else "sumo", "-c", "simulation.sumocfg", "--no-warnings", "--time-to-teleport", "-1", "--no-step-log"]
        traci.start(cmd)
        
    def reset(self):
        if traci.isLoaded():
            traci.close()
        self.start()
        self.current_phase = 0
        self.step_count = 0
        return self._get_state()
    
    def _get_state(self):
        lanes = ["A1A0_0", "A1A0_1", "B0A0_0", "B0A0_1"]
        queue = [traci.lane.getLastStepHaltingNumber(lane) for lane in lanes]
        waiting = [traci.lane.getWaitingTime(lane) / 100.0 for lane in lanes]
        return np.array(queue + waiting + [self.current_phase], dtype=np.float32)
    
    def step(self, action):
        if action != self.current_phase:
            for _ in range(self.yellow_time):
                traci.simulationStep()
                self.step_count += 1
            self.current_phase = action
        
        for _ in range(self.min_green):
            traci.simulationStep()
            self.step_count += 1
        
        next_state = self._get_state()
        reward = self._calculate_reward()
        done = self.step_count >= 3600
        
        return next_state, reward, done, self._get_metrics()
    
    def _calculate_reward(self):
        lanes = ["A1A0_0", "A1A0_1", "B0A0_0", "B0A0_1"]
        total_waiting = sum(traci.lane.getWaitingTime(lane) for lane in lanes)
        total_queue = sum(traci.lane.getLastStepHaltingNumber(lane) for lane in lanes)
        return -(total_waiting + total_queue * 10)
    
    def _get_metrics(self):
        vehicles = traci.vehicle.getIDList()
        lanes = ["A1A0_0", "A1A0_1", "B0A0_0", "B0A0_1"]
        total_waiting = sum(traci.lane.getWaitingTime(lane) for lane in lanes)
        total_queue = sum(traci.lane.getLastStepHaltingNumber(lane) for lane in lanes)
        avg_waiting = total_waiting / max(len(vehicles), 1)
        co2 = sum(traci.vehicle.getCO2Emission(v) for v in vehicles)
        
        return {
            "vehicles": len(vehicles),
            "avg_waiting": avg_waiting,
            "queue": total_queue,
            "co2": co2
        }
    
    def close(self):
        if traci.isLoaded():
            traci.close()
