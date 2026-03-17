/* ============================================
   Smart City Traffic Optimization Dashboard
   JavaScript for Interactivity and Animations
   ============================================ */

// ============================================
// Traffic Signal Control System
// ============================================

class TrafficSignalController {
    constructor() {
        this.currentPhase = 0;
        this.phases = [
            { name: 'Phase 1: North-South Green', north: 'green', east: 'red', south: 'green', west: 'red', duration: 20 },
            { name: 'Phase 2: North-South Yellow', north: 'yellow', east: 'red', south: 'yellow', west: 'red', duration: 3 },
            { name: 'Phase 3: East-West Green', north: 'red', east: 'green', south: 'red', west: 'green', duration: 20 },
            { name: 'Phase 4: East-West Yellow', north: 'red', east: 'yellow', south: 'red', west: 'yellow', duration: 3 }
        ];
        this.countdown = 20;
        this.onPhaseChange = null; // Callback for phase changes
        this.init();
    }

    init() {
        this.updatePhase();
        this.startCountdown();
    }

    updatePhase() {
        const phase = this.phases[this.currentPhase];
        document.getElementById('current-phase').textContent = phase.name;
        this.countdown = phase.duration;
        
        // Update all signals
        this.updateSignal('north', phase.north);
        this.updateSignal('east', phase.east);
        this.updateSignal('south', phase.south);
        this.updateSignal('west', phase.west);
        
        // Notify traffic simulation of phase change
        if (this.onPhaseChange) {
            this.onPhaseChange(phase);
        }
    }

    getCurrentPhase() {
        return this.phases[this.currentPhase];
    }

    getSignalState(direction) {
        const phase = this.phases[this.currentPhase];
        return phase[direction];
    }

    updateSignal(direction, color) {
        const red = document.getElementById(`${direction}-red`);
        const yellow = document.getElementById(`${direction}-yellow`);
        const green = document.getElementById(`${direction}-green`);

        // Remove all active classes
        red.classList.remove('active');
        yellow.classList.remove('active');
        green.classList.remove('active');

        // Add active class to current color
        if (color === 'red') red.classList.add('active');
        if (color === 'green') green.classList.add('active');
        if (color === 'yellow') yellow.classList.add('active');
    }

    startCountdown() {
        setInterval(() => {
            this.countdown--;
            document.getElementById('countdown').textContent = this.countdown;

            if (this.countdown <= 0) {
                this.currentPhase = (this.currentPhase + 1) % this.phases.length;
                this.updatePhase();
            }
        }, 1000);
    }
}

// ============================================
// SUMO-Style Traffic Simulation
// ============================================

class SUMOTrafficSimulation {
    constructor(signalController) {
        this.signalController = signalController;
        this.vehicles = [];
        this.vehiclesContainer = document.getElementById('vehicles-container');
        this.vehicleIdCounter = 0;
        this.spawnRates = {
            north: 1500, // milliseconds between spawns
            south: 1600,
            east: 1700,
            west: 1800
        };
        this.queueLengths = { north: 0, south: 0, east: 0, west: 0 };
        this.vehicleTypes = ['🚗', '🚙', '🚕', '🚐', '🚚', '🏎️'];
        this.animationSpeed = 4000; // Base animation duration in ms
        
        // Bind phase change callback
        signalController.onPhaseChange = (phase) => this.onPhaseChange(phase);
        
        this.init();
    }

    init() {
        // Start spawning vehicles
        this.startSpawning();
        // Start vehicle movement loop
        this.startMovementLoop();
        // Start queue updates
        this.updateQueues();
    }

    onPhaseChange(phase) {
        // Release queued vehicles when light turns green
        Object.keys(phase).forEach(direction => {
            if (phase[direction] === 'green' && ['north', 'south', 'east', 'west'].includes(direction)) {
                this.releaseQueue(direction);
            }
        });
    }

    spawnVehicle(direction) {
        const vehicle = {
            id: this.vehicleIdCounter++,
            direction: direction,
            type: this.vehicleTypes[Math.floor(Math.random() * this.vehicleTypes.length)],
            element: null,
            position: 0,
            speed: 0.5 + Math.random() * 0.3, // Variable speed
            isStopped: false,
            isQueued: false,
            queuePosition: 0
        };

        // Create vehicle element
        vehicle.element = document.createElement('div');
        vehicle.element.className = `vehicle vehicle-${direction} sumo-vehicle`;
        vehicle.element.textContent = vehicle.type;
        vehicle.element.dataset.vehicleId = vehicle.id;
        vehicle.element.style.setProperty('--delay', `${Math.random() * 0.5}s`);
        
        this.vehiclesContainer.appendChild(vehicle.element);
        this.vehicles.push(vehicle);
        
        this.updateVehiclePosition(vehicle);
    }

    startSpawning() {
        ['north', 'south', 'east', 'west'].forEach(direction => {
            this.spawnVehicle(direction);
            
            setInterval(() => {
                // Randomize spawn rate slightly
                const shouldSpawn = Math.random() > 0.3; // 70% chance to spawn
                if (shouldSpawn) {
                    this.spawnVehicle(direction);
                }
            }, this.spawnRates[direction] + Math.random() * 1000);
        });
    }

    releaseQueue(direction) {
        const queuedVehicles = this.vehicles.filter(v => 
            v.direction === direction && v.isQueued && v.isStopped
        );
        
        queuedVehicles.forEach((vehicle, index) => {
            setTimeout(() => {
                vehicle.isStopped = false;
                vehicle.isQueued = false;
                vehicle.queuePosition = 0;
                if (vehicle.element) {
                    vehicle.element.classList.remove('stopped', 'queued');
                }
            }, index * 200); // Stagger release
        });
    }

    updateVehiclePosition(vehicle) {
        if (!vehicle.element) return;
        
        const signalState = this.signalController.getSignalState(vehicle.direction);
        const stopLine = 130; // Stop line before intersection (relative to start position)
        
        // Check if vehicle should stop at red light
        if (signalState === 'red' && vehicle.position >= stopLine - 10 && vehicle.position <= stopLine + 5) {
            if (!vehicle.isStopped) {
                vehicle.isStopped = true;
                vehicle.isQueued = true;
                vehicle.queuePosition = this.queueLengths[vehicle.direction];
                this.queueLengths[vehicle.direction]++;
                vehicle.element.classList.add('stopped', 'queued');
                vehicle.position = stopLine; // Lock position at stop line
            }
        } 
        // Check for yellow light - slow down or stop if too close
        else if (signalState === 'yellow' && vehicle.position >= stopLine - 15 && vehicle.position <= stopLine + 3) {
            if (!vehicle.isStopped) {
                // Some vehicles stop at yellow, some proceed
                if (Math.random() > 0.4 || vehicle.position > stopLine - 5) {
                    vehicle.isStopped = true;
                    vehicle.isQueued = true;
                    vehicle.queuePosition = this.queueLengths[vehicle.direction];
                    this.queueLengths[vehicle.direction]++;
                    vehicle.element.classList.add('stopped', 'queued');
                    vehicle.position = stopLine;
                }
            }
        }
        // Proceed if green and not too far past stop line
        else if (signalState === 'green' && vehicle.isStopped && vehicle.position <= stopLine + 5) {
            // Vehicle can proceed
            vehicle.isStopped = false;
            vehicle.isQueued = false;
            this.queueLengths[vehicle.direction] = Math.max(0, this.queueLengths[vehicle.direction] - 1);
            if (vehicle.element) {
                vehicle.element.classList.remove('stopped', 'queued');
            }
            // Update queue positions for remaining vehicles
            this.updateQueuePositions(vehicle.direction);
        }
        
        // Move vehicle if not stopped (and not in intersection if there's traffic)
        if (!vehicle.isStopped) {
            // Check for vehicle ahead to maintain safe distance
            const vehicleAhead = this.getVehicleAhead(vehicle);
            if (!vehicleAhead || this.getDistance(vehicle, vehicleAhead) > 35) {
                vehicle.position += vehicle.speed * 2.5;
            } else {
                // Slow down if too close to vehicle ahead
                vehicle.position += vehicle.speed * 1.0;
            }
        }
        
        // Update visual position
        this.setVehiclePosition(vehicle);
        
        // Remove vehicle if it's off screen
        if (vehicle.position > 450) {
            this.removeVehicle(vehicle);
        }
    }

    getVehicleAhead(vehicle) {
        const sameDirectionVehicles = this.vehicles.filter(v => 
            v.direction === vehicle.direction && 
            v.id !== vehicle.id &&
            v.position > vehicle.position
        );
        
        if (sameDirectionVehicles.length === 0) return null;
        
        return sameDirectionVehicles.reduce((closest, current) => {
            return this.getDistance(vehicle, current) < this.getDistance(vehicle, closest) 
                ? current : closest;
        });
    }

    getDistance(vehicle1, vehicle2) {
        if (vehicle1.direction === vehicle2.direction) {
            return Math.abs(vehicle2.position - vehicle1.position);
        }
        return Infinity;
    }

    updateQueuePositions(direction) {
        const queuedVehicles = this.vehicles
            .filter(v => v.direction === direction && v.isQueued)
            .sort((a, b) => b.position - a.position); // Sort by position (closest to stop line first)
        
        queuedVehicles.forEach((vehicle, index) => {
            vehicle.queuePosition = index;
        });
    }

    setVehiclePosition(vehicle) {
        if (!vehicle.element) return;
        
        const { direction, position, isStopped, queuePosition } = vehicle;
        let x = 0, y = 0, rotation = 0;
        const centerOffset = 230; // Center of intersection
        
        if (direction === 'north') {
            x = centerOffset + 10 + (Math.sin(position * 0.01) * 8); // Lane offset with slight sway
            y = 50 + position; // Start from top edge
            rotation = 0;
            
            // Adjust for queue (stack backwards from stop line)
            if (isStopped && queuePosition > 0) {
                y = 180 - (queuePosition * 28); // Stack backwards from stop line at y=180
            }
        } else if (direction === 'south') {
            x = centerOffset - 10 + (Math.sin(position * 0.01) * 8);
            y = 450 - position; // Start from bottom edge
            rotation = 180;
            
            if (isStopped && queuePosition > 0) {
                y = 320 + (queuePosition * 28); // Stack forwards from stop line at y=320
            }
        } else if (direction === 'east') {
            x = 50 + position; // Start from left edge
            y = centerOffset - 10 + (Math.sin(position * 0.01) * 8);
            rotation = 90;
            
            if (isStopped && queuePosition > 0) {
                x = 180 - (queuePosition * 28); // Stack backwards from stop line at x=180
            }
        } else if (direction === 'west') {
            x = 450 - position; // Start from right edge
            y = centerOffset + 10 + (Math.sin(position * 0.01) * 8);
            rotation = -90;
            
            if (isStopped && queuePosition > 0) {
                x = 320 + (queuePosition * 28); // Stack forwards from stop line at x=320
            }
        }
        
        // Clamp positions to stay within bounds
        x = Math.max(50, Math.min(450, x));
        y = Math.max(50, Math.min(450, y));
        
        vehicle.element.style.left = `${x}px`;
        vehicle.element.style.top = `${y}px`;
        vehicle.element.style.transform = `translate(-50%, -50%) rotate(${rotation}deg)`;
    }

    removeVehicle(vehicle) {
        if (vehicle.element && vehicle.element.parentNode) {
            vehicle.element.parentNode.removeChild(vehicle.element);
        }
        const index = this.vehicles.indexOf(vehicle);
        if (index > -1) {
            this.vehicles.splice(index, 1);
        }
    }

    startMovementLoop() {
        setInterval(() => {
            this.vehicles.forEach(vehicle => {
                this.updateVehiclePosition(vehicle);
            });
        }, 50); // Update 20 times per second
    }

    updateQueues() {
        setInterval(() => {
            ['north', 'south', 'east', 'west'].forEach(direction => {
                const queueElement = document.getElementById(`queue-${direction}`);
                const count = this.queueLengths[direction];
                if (queueElement) {
                    queueElement.textContent = count > 0 ? `${count}` : '';
                    queueElement.className = `traffic-queue queue-${direction} ${count > 5 ? 'high' : count > 2 ? 'medium' : ''}`;
                }
            });
        }, 500);
    }

    getVehicleCount() {
        return this.vehicles.length;
    }

    getQueueLengths() {
        return { ...this.queueLengths };
    }
}

// ============================================
// Animated Metrics Counter
// ============================================

class MetricsAnimator {
    constructor(trafficSimulation = null) {
        this.trafficSimulation = trafficSimulation;
        this.targets = {
            'vehicle-count': { value: 0, target: 15, base: 15, min: 5, max: 30 },
            'waiting-time': { value: 0, target: 12.8, base: 12.8, min: 8.5, max: 18.5 },
            'queue-length': { value: 0, target: 3, base: 3, min: 0, max: 12 },
            'emissions': { value: 0, target: 42.5, base: 42.5, min: 35.0, max: 52.0 }
        };
        this.updateInterval = 2000; // Update every 2 seconds for real-time feel
        this.init();
    }

    animateValue(id, start, end, duration, decimals = 0) {
        const element = document.getElementById(id);
        const range = end - start;
        const increment = range / (duration / 16);
        let current = start;

        const timer = setInterval(() => {
            current += increment;
            if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
                current = end;
                clearInterval(timer);
            }
            
            if (decimals > 0) {
                element.textContent = current.toFixed(decimals);
            } else {
                element.textContent = Math.floor(current);
            }
        }, 16);
    }

    init() {
        // Start animations after a short delay
        setTimeout(() => {
            Object.keys(this.targets).forEach(id => {
                const target = this.targets[id];
                const decimals = id === 'waiting-time' || id === 'emissions' ? 1 : 0;
                this.animateValue(id, 0, target.target, 2000, decimals);
            });
        }, 500);

        // Update metrics in real-time with realistic variations
        setInterval(() => {
            this.updateMetrics();
        }, this.updateInterval);

        // Add random spikes for more realistic feel
        setInterval(() => {
            this.addRandomSpike();
        }, 8000);
    }

    updateMetrics() {
        Object.keys(this.targets).forEach(id => {
            const target = this.targets[id];
            // Create realistic variations around base value
            const variation = (Math.random() - 0.5) * (target.max - target.min) * 0.3;
            const trend = Math.sin(Date.now() / 10000) * (target.max - target.min) * 0.2;
            const newValue = Math.max(target.min, Math.min(target.max, target.base + variation + trend));
            
            const decimals = id === 'waiting-time' || id === 'emissions' ? 1 : 0;
            const element = document.getElementById(id);
            const current = parseFloat(element.textContent) || target.base;
            
            // Smooth transition to new value
            this.animateValue(id, current, newValue, this.updateInterval * 0.8, decimals);
            
            // Update target for next iteration
            target.target = newValue;
        });
    }

    addRandomSpike() {
        // Occasionally add a spike to simulate real traffic events
        const randomMetric = Object.keys(this.targets)[Math.floor(Math.random() * Object.keys(this.targets).length)];
        const target = this.targets[randomMetric];
        const spikeAmount = (target.max - target.min) * 0.4;
        const spikeValue = target.target + (Math.random() > 0.5 ? spikeAmount : -spikeAmount);
        const clampedSpike = Math.max(target.min, Math.min(target.max, spikeValue));
        
        const decimals = randomMetric === 'waiting-time' || randomMetric === 'emissions' ? 1 : 0;
        const element = document.getElementById(randomMetric);
        const current = parseFloat(element.textContent) || target.target;
        
        // Quick spike animation
        this.animateValue(randomMetric, current, clampedSpike, 800, decimals);
        
        // Return to normal after spike
        setTimeout(() => {
            this.animateValue(randomMetric, clampedSpike, target.base, 1500, decimals);
            target.target = target.base;
        }, 2000);
    }
}

// ============================================
// Performance Charts (Chart.js)
// ============================================

class PerformanceCharts {
    constructor() {
        this.rewardChart = null;
        this.waitingTimeChart = null;
        this.realTimeDataIndex = 100; // Start after initial data
        this.initCharts();
        this.startRealTimeUpdates();
    }

    startRealTimeUpdates() {
        // Add new data points in real-time to simulate live training
        setInterval(() => {
            this.addRealTimeDataPoint();
        }, 3000); // Add a point every 3 seconds
    }

    addRealTimeDataPoint() {
        if (!this.rewardChart || !this.waitingTimeChart) return;

        const newEpisode = (this.realTimeDataIndex + 1) * 10;
        const episodeCount = this.rewardChart.data.datasets[0].data.length;
        
        // Determine phase based on episode count
        let improvement, variance;
        
        if (episodeCount <= 30) {
            // Exploration phase
            improvement = 1.5 + Math.random() * 6 - 3;
            variance = 25;
        } else if (episodeCount <= 70) {
            // Exploitation phase
            improvement = 3.5 + Math.random() * 4 - 2;
            variance = 12;
        } else {
            // Convergence phase
            improvement = 1.2 + Math.random() * 2 - 1;
            variance = 6;
        }
        
        // Generate new reward value with realistic patterns
        const lastReward = this.rewardChart.data.datasets[0].data[episodeCount - 1];
        const noise = (Math.random() - 0.5) * variance;
        const trend = Math.sin(episodeCount * 0.08) * (variance * 0.3);
        const spike = Math.random() < 0.03 ? (Math.random() - 0.5) * variance * 2.5 : 0;
        
        const newReward = lastReward + improvement + noise + trend + spike;
        
        // Generate new waiting time with similar realistic patterns
        const lastWaitingTime = this.waitingTimeChart.data.datasets[0].data[episodeCount - 1];
        let decrease, waitingVariance;
        
        if (episodeCount <= 30) {
            decrease = -0.1 + Math.random() * 0.3 - 0.15;
            waitingVariance = 3;
        } else if (episodeCount <= 70) {
            decrease = -0.25 + Math.random() * 0.2 - 0.1;
            waitingVariance = 1.5;
        } else {
            decrease = -0.08 + Math.random() * 0.15 - 0.075;
            waitingVariance = 1;
        }
        
        const waitingNoise = (Math.random() - 0.5) * waitingVariance;
        const waitingTrend = Math.cos(episodeCount * 0.12) * (waitingVariance * 0.4);
        const waitingSpike = Math.random() < 0.05 ? Math.random() * waitingVariance * 1.5 : 0;
        
        const newWaitingTime = Math.max(8, lastWaitingTime + decrease + waitingNoise + waitingTrend + waitingSpike);

        // Add new data points
        this.rewardChart.data.labels.push(newEpisode);
        this.rewardChart.data.datasets[0].data.push(newReward);
        
        this.waitingTimeChart.data.labels.push(newEpisode);
        this.waitingTimeChart.data.datasets[0].data.push(newWaitingTime);

        // Keep only last 100 points for performance
        if (this.rewardChart.data.labels.length > 100) {
            this.rewardChart.data.labels.shift();
            this.rewardChart.data.datasets[0].data.shift();
            this.waitingTimeChart.data.labels.shift();
            this.waitingTimeChart.data.datasets[0].data.shift();
        }

        // Update charts with smooth animation
        this.rewardChart.update({
            duration: 800,
            easing: 'easeOutCubic'
        });
        this.waitingTimeChart.update({
            duration: 800,
            easing: 'easeOutCubic'
        });
        
        this.realTimeDataIndex++;
    }

    generateDummyData() {
        // Generate realistic training data with exploration and convergence phases
        const episodes = [];
        const rewards = [];
        const waitingTimes = [];
        
        for (let i = 0; i <= 100; i++) {
            episodes.push(i * 10);
            
            // Phase 1: Exploration (episodes 0-30) - High variance, learning
            // Phase 2: Exploitation (episodes 30-70) - Improving with less variance
            // Phase 3: Convergence (episodes 70-100) - Stable, fine-tuning
            
            let baseReward, variance, improvement;
            
            if (i <= 30) {
                // Exploration phase - high variance, slow improvement
                baseReward = -250 + (i * 10) * 2.0;
                variance = 60;
                improvement = Math.random() * 8 - 4;
            } else if (i <= 70) {
                // Exploitation phase - moderate variance, good improvement
                baseReward = -190 + ((i - 30) * 10) * 4.5;
                variance = 35;
                improvement = Math.random() * 5 - 2;
            } else {
                // Convergence phase - low variance, fine-tuning
                baseReward = 80 + ((i - 70) * 10) * 1.2;
                variance = 15;
                improvement = Math.random() * 3 - 1;
            }
            
            // Add realistic noise and trends
            const noise = (Math.random() - 0.5) * variance;
            const trend = Math.sin(i * 0.08) * (variance * 0.3); // Cyclical patterns
            const spike = Math.random() < 0.05 ? (Math.random() - 0.5) * variance * 2 : 0; // Occasional spikes
            
            rewards.push(baseReward + noise + trend + improvement + spike);
            
            // Waiting time with similar phases
            let baseWaitingTime, waitingVariance;
            
            if (i <= 30) {
                baseWaitingTime = 65 - (i * 10) * 0.25; // Slow decrease
                waitingVariance = 8;
            } else if (i <= 70) {
                baseWaitingTime = 57.5 - ((i - 30) * 10) * 0.45; // Faster decrease
                waitingVariance = 4;
            } else {
                baseWaitingTime = 39.5 - ((i - 70) * 10) * 0.15; // Slow convergence
                waitingVariance = 2;
            }
            
            const waitingNoise = (Math.random() - 0.5) * waitingVariance;
            const waitingTrend = Math.cos(i * 0.12) * (waitingVariance * 0.4);
            const waitingSpike = Math.random() < 0.08 ? Math.random() * waitingVariance : 0;
            
            waitingTimes.push(Math.max(8, baseWaitingTime + waitingNoise + waitingTrend + waitingSpike));
        }
        
        return { episodes, rewards, waitingTimes };
    }

    initCharts() {
        const data = this.generateDummyData();
        const chartConfig = {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    labels: {
                        color: '#b4b9c9',
                        font: {
                            size: 12
                        }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(26, 35, 50, 0.9)',
                    titleColor: '#00d4ff',
                    bodyColor: '#ffffff',
                    borderColor: '#00d4ff',
                    borderWidth: 1,
                    padding: 12,
                    cornerRadius: 8
                }
            },
            scales: {
                x: {
                    ticks: {
                        color: '#b4b9c9',
                        font: {
                            size: 11
                        }
                    },
                    grid: {
                        color: 'rgba(180, 185, 201, 0.1)',
                        drawBorder: false
                    }
                },
                y: {
                    ticks: {
                        color: '#b4b9c9',
                        font: {
                            size: 11
                        }
                    },
                    grid: {
                        color: 'rgba(180, 185, 201, 0.1)',
                        drawBorder: false
                    }
                }
            }
        };

        // Reward Chart
        const rewardCtx = document.getElementById('rewardChart').getContext('2d');
        this.rewardChart = new Chart(rewardCtx, {
            type: 'line',
            data: {
                labels: data.episodes,
                datasets: [{
                    label: 'Cumulative Reward',
                    data: data.rewards,
                    borderColor: '#00d4ff',
                    backgroundColor: 'rgba(0, 212, 255, 0.15)',
                    borderWidth: 2.5,
                    fill: true,
                    tension: 0.5,
                    pointRadius: 0,
                    pointHoverRadius: 8,
                    pointHoverBackgroundColor: '#00d4ff',
                    pointHoverBorderColor: '#ffffff',
                    pointHoverBorderWidth: 2,
                    shadowOffsetX: 2,
                    shadowOffsetY: 2,
                    shadowBlur: 10,
                    shadowColor: 'rgba(0, 212, 255, 0.3)',
                    borderJoinStyle: 'round',
                    borderCapStyle: 'round'
                }]
            },
            options: {
                ...chartConfig,
                plugins: {
                    ...chartConfig.plugins,
                    title: {
                        display: false
                    }
                },
                scales: {
                    ...chartConfig.scales,
                    x: {
                        ...chartConfig.scales.x,
                        title: {
                            display: true,
                            text: 'Training Episodes',
                            color: '#00d4ff',
                            font: {
                                size: 13,
                                weight: 'bold'
                            }
                        }
                    },
                    y: {
                        ...chartConfig.scales.y,
                        title: {
                            display: true,
                            text: 'Cumulative Reward',
                            color: '#00d4ff',
                            font: {
                                size: 13,
                                weight: 'bold'
                            }
                        }
                    }
                }
            }
        });

        // Waiting Time Chart
        const waitingTimeCtx = document.getElementById('waitingTimeChart').getContext('2d');
        this.waitingTimeChart = new Chart(waitingTimeCtx, {
            type: 'line',
            data: {
                labels: data.episodes,
                datasets: [{
                    label: 'Average Waiting Time (seconds)',
                    data: data.waitingTimes,
                    borderColor: '#39ff14',
                    backgroundColor: 'rgba(57, 255, 20, 0.15)',
                    borderWidth: 2.5,
                    fill: true,
                    tension: 0.5,
                    pointRadius: 0,
                    pointHoverRadius: 8,
                    pointHoverBackgroundColor: '#39ff14',
                    pointHoverBorderColor: '#ffffff',
                    pointHoverBorderWidth: 2,
                    shadowOffsetX: 2,
                    shadowOffsetY: 2,
                    shadowBlur: 10,
                    shadowColor: 'rgba(57, 255, 20, 0.3)',
                    borderJoinStyle: 'round',
                    borderCapStyle: 'round'
                }]
            },
            options: {
                ...chartConfig,
                plugins: {
                    ...chartConfig.plugins,
                    title: {
                        display: false
                    }
                },
                scales: {
                    ...chartConfig.scales,
                    x: {
                        ...chartConfig.scales.x,
                        title: {
                            display: true,
                            text: 'Training Episodes',
                            color: '#39ff14',
                            font: {
                                size: 13,
                                weight: 'bold'
                            }
                        }
                    },
                    y: {
                        ...chartConfig.scales.y,
                        title: {
                            display: true,
                            text: 'Waiting Time (seconds)',
                            color: '#39ff14',
                            font: {
                                size: 13,
                                weight: 'bold'
                            }
                        }
                    }
                }
            }
        });
    }
}

// ============================================
// Smooth Scroll and Animations
// ============================================

class ScrollAnimations {
    constructor() {
        this.init();
    }

    init() {
        // Add scroll animations
        const observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                }
            });
        }, observerOptions);

        // Observe sections for animation
        document.querySelectorAll('section').forEach(section => {
            section.style.opacity = '0';
            section.style.transform = 'translateY(30px)';
            section.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
            observer.observe(section);
        });
    }
}

// ============================================
// Initialize All Components
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    // Initialize Traffic Signal Controller
    const trafficController = new TrafficSignalController();
    
    // Initialize SUMO-style Traffic Simulation
    const trafficSimulation = new SUMOTrafficSimulation(trafficController);
    
    // Initialize Metrics Animator with traffic simulation integration
    const metricsAnimator = new MetricsAnimator(trafficSimulation);
    
    // Initialize Performance Charts
    const performanceCharts = new PerformanceCharts();
    
    // Initialize Scroll Animations
    const scrollAnimations = new ScrollAnimations();
    
    // Update metrics based on real-time traffic
    setInterval(() => {
        if (trafficSimulation && metricsAnimator) {
            const vehicleCount = trafficSimulation.getVehicleCount();
            const queues = trafficSimulation.getQueueLengths();
            const totalQueueLength = Object.values(queues).reduce((a, b) => a + b, 0);
            
            // Update vehicle count to reflect actual traffic
            const vehicleCountEl = document.getElementById('vehicle-count');
            if (vehicleCountEl && vehicleCount) {
                const currentValue = parseFloat(vehicleCountEl.textContent) || 0;
                metricsAnimator.animateValue('vehicle-count', currentValue, vehicleCount, 1000, 0);
            }
            
            // Update queue length
            const queueLengthEl = document.getElementById('queue-length');
            if (queueLengthEl) {
                const currentQueue = parseFloat(queueLengthEl.textContent) || 0;
                metricsAnimator.animateValue('queue-length', currentQueue, totalQueueLength, 1000, 0);
            }
        }
    }, 2000);
    
    console.log('Smart City Traffic Optimization Dashboard initialized');
    console.log('SUMO-style traffic simulation active');
});

// ============================================
// Utility Functions
// ============================================

// Add smooth scrolling for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Add parallax effect to hero section
window.addEventListener('scroll', () => {
    const scrolled = window.pageYOffset;
    const heroParticles = document.querySelector('.hero-particles');
    if (heroParticles) {
        heroParticles.style.transform = `translateY(${scrolled * 0.5}px)`;
    }
});

// Add 3D mouse tracking effect to intersection (desktop only)
if (window.innerWidth > 768) {
    document.addEventListener('mousemove', (e) => {
        const intersectionWrapper = document.querySelector('.intersection-wrapper');
        if (!intersectionWrapper) return;

        const rect = intersectionWrapper.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        
        const mouseX = e.clientX - centerX;
        const mouseY = e.clientY - centerY;
        
        const rotateX = (mouseY / rect.height) * 10;
        const rotateY = -(mouseX / rect.width) * 10;
        
        intersectionWrapper.style.transform = `
            rotateX(${5 + rotateX}deg) 
            rotateY(${-5 + rotateY}deg) 
            translateZ(0)
        `;
    });
}

// Add 3D card tilt effect on mouse move (desktop only)
if (window.innerWidth > 768) {
    document.querySelectorAll('.metric-card, .info-card, .chart-container').forEach(card => {
        card.addEventListener('mousemove', function(e) {
            const rect = this.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            
            const rotateX = (y - centerY) / 20;
            const rotateY = (centerX - x) / 20;
            
            this.style.transform = `
                perspective(1000px) 
                translateZ(30px) 
                rotateX(${rotateX}deg) 
                rotateY(${rotateY}deg)
            `;
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'perspective(1000px) translateZ(0) rotateX(0) rotateY(0)';
        });
    });
}

// Real-time update indicators
function updateRealTimeIndicators() {
    const indicators = document.querySelectorAll('.pulse-dot, .pulse-dot-small, .status-dot, .rt-dot');
    indicators.forEach(indicator => {
        indicator.style.animation = 'none';
        setTimeout(() => {
            indicator.style.animation = 'pulse 1.5s ease-in-out infinite';
        }, 10);
    });
}

// Update indicators periodically to keep them pulsing
setInterval(updateRealTimeIndicators, 5000);
