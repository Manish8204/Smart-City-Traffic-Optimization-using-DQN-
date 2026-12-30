"""Local SUMO experiment with two actions and a three-second yellow interval."""
from pathlib import Path
import numpy as np
import traci

class TrafficEnv:
    lanes = ("NC_0","SC_0","EC_0","WC_0")
    tl_id = "C"
    min_green = 10
    yellow_time = 3

    def __init__(self, gui=False, horizon=3600):
        self.gui, self.horizon = gui, horizon
        self.step_count = self.current_phase = 0

    def start(self):
        config = Path(__file__).with_name("controlled.sumocfg")
        traci.start(["sumo-gui" if self.gui else "sumo", "-c", str(config),
                     "--seed", "42", "--no-step-log", "--time-to-teleport", "-1"])

    def reset(self):
        self.close()
        self.last_switch = 0
        self.start()
        self.current_phase = self.step_count = 0
        self._set_signal(0, self.min_green)
        return self._get_state()

    def _set_signal(self, phase, duration):
        traci.trafficlight.setPhase(self.tl_id, phase)
        traci.trafficlight.setPhaseDuration(self.tl_id, duration+1)

    def _advance(self, seconds):
        for _ in range(min(self.horizon-self.step_count, seconds)):
            traci.simulationStep()
            self.step_count += 1

    def _get_state(self):
        counts = [traci.lane.getLastStepHaltingNumber(l) for l in self.lanes]
        waits = [traci.lane.getWaitingTime(l)/100.0 for l in self.lanes]
        return np.asarray(counts + waits + [self.current_phase], dtype=np.float32)

    def guard(self, requested):
        """Bound green time with an opposing queue, including during exploration."""
        if requested not in (0, 1):
            raise ValueError("Expected a binary phase")
        q = self._get_state()[:4]
        ns, ew = float(sum(q[:2])), float(sum(q[2:]))
        current, waiting = (ns, ew) if self.current_phase == 0 else (ew, ns)
        if waiting and (self.step_count-self.last_switch >= 30 or waiting >= current + 4):
            return 1 - self.current_phase
        return int(requested)

    def step(self, action):
        if action not in (0,1):
            raise ValueError("Expected 0 for north/south or 1 for east/west")
        if self.step_count >= self.horizon:
            raise RuntimeError("Episode completed. Call reset()")
        if action != self.current_phase:
            self._set_signal(2*self.current_phase+1, self.yellow_time)
            self._advance(self.yellow_time)
            self.current_phase = int(action)
            self.last_switch = self.step_count
        self._set_signal(2*self.current_phase, self.min_green)
        self._advance(self.min_green)
        metrics = self._get_metrics()
        return self._get_state(), self._calculate_reward(), self.step_count >= self.horizon, metrics

    def _calculate_reward(self):
        return -sum(traci.lane.getWaitingTime(l)+10*traci.lane.getLastStepHaltingNumber(l) for l in self.lanes)

    def _get_metrics(self):
        ids = traci.vehicle.getIDList()
        return dict(vehicles=len(ids),
                    avg_waiting=sum(traci.vehicle.getWaitingTime(v) for v in ids)/max(len(ids),1),
                    queue=sum(traci.lane.getLastStepHaltingNumber(l) for l in self.lanes),
                    co2=sum(traci.vehicle.getCO2Emission(v) for v in ids))

    def close(self):
        if traci.isLoaded():
            traci.close()
