        class SchedulingVisualizer {
            constructor() {
                this.processes = [];
                this.nextPid = 1;
                this.initializeEventListeners();
            }

            initializeEventListeners() {
                // Module switching
                document.getElementById('module-select').addEventListener('change', (e) => {
                    this.switchModule(e.target.value);
                });

                // CPU algorithm selection
                document.getElementById('cpu-algorithm').addEventListener('change', () => {
                    this.updateAlgorithmInputs();
                });

                // Process management
                document.getElementById('add-process').addEventListener('click', () => {
                    this.addProcess();
                });

                document.getElementById('simulate-cpu').addEventListener('click', () => {
                    this.simulateCPU();
                });

                document.getElementById('clear-cpu').addEventListener('click', () => {
                    this.clearCPU();
                });

                // Disk scheduling
                document.getElementById('simulate-disk').addEventListener('click', () => {
                    this.simulateDisk();
                });

                document.getElementById('clear-disk').addEventListener('click', () => {
                    this.clearDisk();
                });

                // Initialize UI
                this.updateAlgorithmInputs();
            }

            switchModule(module) {
                const cpuModule = document.getElementById('cpu-module');
                const diskModule = document.getElementById('disk-module');

                if (module === 'cpu') {
                    cpuModule.classList.add('active');
                    diskModule.classList.remove('active');
                } else {
                    diskModule.classList.add('active');
                    cpuModule.classList.remove('active');
                }
            }

            updateAlgorithmInputs() {
                const algorithm = document.getElementById('cpu-algorithm').value;
                const timeQuantumInput = document.getElementById('time-quantum-input');
                const priorityInput = document.getElementById('priority-input');
                const priorityHeader = document.getElementById('priority-header');

                // Show/hide time quantum for Round Robin
                if (algorithm === 'rr') {
                    timeQuantumInput.classList.remove('hidden');
                } else {
                    timeQuantumInput.classList.add('hidden');
                }

                // Show/hide priority for Priority scheduling
                if (algorithm === 'priority') {
                    priorityInput.style.display = 'flex';
                    priorityHeader.style.display = 'table-cell';
                } else {
                    priorityInput.style.display = 'none';
                    priorityHeader.style.display = 'none';
                }

                this.updateProcessTable();
            }

            addProcess() {
                const arrivalTime = parseInt(document.getElementById('arrival-time').value) || 0;
                const burstTime = parseInt(document.getElementById('burst-time').value) || 1;
                const priority = parseInt(document.getElementById('priority').value) || 1;

                if (burstTime <= 0) {
                    alert('Burst time must be greater than 0');
                    return;
                }

                const process = {
                    pid: this.nextPid++,
                    arrivalTime,
                    burstTime,
                    priority,
                    startTime: -1,
                    completionTime: 0,
                    turnaroundTime: 0,
                    waitingTime: 0,
                    responseTime: 0
                };

                this.processes.push(process);
                this.updateProcessTable();
                this.clearInputs();
            }

            clearInputs() {
                document.getElementById('arrival-time').value = '0';
                document.getElementById('burst-time').value = '1';
                document.getElementById('priority').value = '1';
            }

            updateProcessTable() {
                const tbody = document.getElementById('processes-tbody');
                tbody.innerHTML = '';

                this.processes.forEach(process => {
                    const row = document.createElement('tr');
                    const algorithm = document.getElementById('cpu-algorithm').value;
                    
                    row.innerHTML = `
                        <td>P${process.pid}</td>
                        <td>${process.arrivalTime}</td>
                        <td>${process.burstTime}</td>
                        ${algorithm === 'priority' ? `<td>${process.priority}</td>` : ''}
                        <td>
                            <button class="remove-btn" onclick="scheduler.removeProcess(${process.pid})">
                                Remove
                            </button>
                        </td>
                    `;
                    tbody.appendChild(row);
                });
            }

            removeProcess(pid) {
                this.processes = this.processes.filter(p => p.pid !== pid);
                this.updateProcessTable();
            }

            simulateCPU() {
                if (this.processes.length === 0) {
                    alert('Please add at least one process');
                    return;
                }

                const algorithm = document.getElementById('cpu-algorithm').value;
                let result;

                switch (algorithm) {
                    case 'fcfs':
                        result = this.fcfsScheduling();
                        break;
                    case 'sjf':
                        result = this.sjfScheduling();
                        break;
                    case 'srtf':
                        result = this.srtfScheduling();
                        break;
                    case 'rr':
                        const quantum = parseInt(document.getElementById('time-quantum').value) || 2;
                        result = this.roundRobinScheduling(quantum);
                        break;
                    case 'priority':
                        result = this.priorityScheduling();
                        break;
                    default:
                        alert('Please select a valid algorithm');
                        return;
                }

                this.displayGanttChart(result.ganttChart);
                this.displayResults(result.processes);
                this.calculateMetrics(result.processes, result.totalTime);
            }

            fcfsScheduling() {
                const processes = [...this.processes].sort((a, b) => a.arrivalTime - b.arrivalTime);
                const ganttChart = [];
                let currentTime = 0;

                processes.forEach(process => {
                    if (currentTime < process.arrivalTime) {
                        currentTime = process.arrivalTime;
                    }

                    process.startTime = currentTime;
                    process.completionTime = currentTime + process.burstTime;
                    process.turnaroundTime = process.completionTime - process.arrivalTime;
                    process.waitingTime = process.turnaroundTime - process.burstTime;
                    process.responseTime = process.startTime - process.arrivalTime;

                    ganttChart.push({
                        pid: process.pid,
                        startTime: currentTime,
                        endTime: process.completionTime
                    });

                    currentTime = process.completionTime;
                });

                return { processes, ganttChart, totalTime: currentTime };
            }

            sjfScheduling() {
                const processes = [...this.processes];
                const ganttChart = [];
                const completed = [];
                let currentTime = 0;

                while (completed.length < processes.length) {
                    const availableProcesses = processes.filter(p => 
                        p.arrivalTime <= currentTime && !completed.includes(p.pid)
                    );

                    if (availableProcesses.length === 0) {
                        currentTime++;
                        continue;
                    }

                    const shortestJob = availableProcesses.reduce((min, p) => 
                        p.burstTime < min.burstTime ? p : min
                    );

                    shortestJob.startTime = currentTime;
                    shortestJob.completionTime = currentTime + shortestJob.burstTime;
                    shortestJob.turnaroundTime = shortestJob.completionTime - shortestJob.arrivalTime;
                    shortestJob.waitingTime = shortestJob.turnaroundTime - shortestJob.burstTime;
                    shortestJob.responseTime = shortestJob.startTime - shortestJob.arrivalTime;

                    ganttChart.push({
                        pid: shortestJob.pid,
                        startTime: currentTime,
                        endTime: shortestJob.completionTime
                    });

                    currentTime = shortestJob.completionTime;
                    completed.push(shortestJob.pid);
                }

                return { processes, ganttChart, totalTime: currentTime };
            }

            srtfScheduling() {
                const processes = this.processes.map(p => ({ ...p, remainingTime: p.burstTime }));
                const ganttChart = [];
                const completed = [];
                let currentTime = 0;
                let executingProcess = null;
                let segmentStart = 0;

                while (completed.length < processes.length) {
                    // Get available processes
                    const availableProcesses = processes.filter(p => 
                        p.arrivalTime <= currentTime && !completed.includes(p.pid)
                    );

                    if (availableProcesses.length === 0) {
                        currentTime++;
                        continue;
                    }

                    // Find process with shortest remaining time
                    const shortestRemaining = availableProcesses.reduce((min, p) => 
                        p.remainingTime < min.remainingTime ? p : min
                    );

                    // Check if we need to preempt
                    if (executingProcess && executingProcess.pid !== shortestRemaining.pid) {
                        // Add current segment to Gantt chart
                        ganttChart.push({
                            pid: executingProcess.pid,
                            startTime: segmentStart,
                            endTime: currentTime
                        });
                        executingProcess = shortestRemaining;
                        segmentStart = currentTime;
                    } else if (!executingProcess) {
                        executingProcess = shortestRemaining;
                        segmentStart = currentTime;
                    }

                    // Set start time and response time for first execution
                    if (executingProcess.startTime === -1) {
                        executingProcess.startTime = currentTime;
                        executingProcess.responseTime = currentTime - executingProcess.arrivalTime;
                    }

                    // Execute for 1 time unit
                    executingProcess.remainingTime--;
                    currentTime++;

                    // Check if process is completed
                    if (executingProcess.remainingTime === 0) {
                        executingProcess.completionTime = currentTime;
                        executingProcess.turnaroundTime = executingProcess.completionTime - executingProcess.arrivalTime;
                        executingProcess.waitingTime = executingProcess.turnaroundTime - executingProcess.burstTime;
                        completed.push(executingProcess.pid);

                        // Add final segment
                        ganttChart.push({
                            pid: executingProcess.pid,
                            startTime: segmentStart,
                            endTime: currentTime
                        });

                        executingProcess = null;
                    }
                }

                return { processes, ganttChart, totalTime: currentTime };
            }

            roundRobinScheduling(quantum) {
                const processes = this.processes.map(p => ({ ...p, remainingTime: p.burstTime }));
                const ganttChart = [];
                const queue = [];
                const completed = [];
                const inQueue = new Set();
                let currentTime = 0;

                // Add initial processes to queue
                processes.forEach(p => {
                    if (p.arrivalTime <= currentTime) {
                        queue.push(p);
                        inQueue.add(p.pid);
                    }
                });

                while (completed.length < processes.length) {
                    // Add newly arrived processes to queue
                    processes.forEach(p => {
                        if (p.arrivalTime <= currentTime && 
                            !inQueue.has(p.pid) && 
                            !completed.includes(p.pid)) {
                            queue.push(p);
                            inQueue.add(p.pid);
                        }
                    });

                    if (queue.length === 0) {
                        currentTime++;
                        continue;
                    }

                    const currentProcess = queue.shift();
                    inQueue.delete(currentProcess.pid);
                    
                    if (currentProcess.startTime === -1) {
                        currentProcess.startTime = currentTime;
                        currentProcess.responseTime = currentTime - currentProcess.arrivalTime;
                    }

                    const executionTime = Math.min(quantum, currentProcess.remainingTime);
                    const startTime = currentTime;
                    currentTime += executionTime;
                    currentProcess.remainingTime -= executionTime;

                    ganttChart.push({
                        pid: currentProcess.pid,
                        startTime: startTime,
                        endTime: currentTime
                    });

                    // Add newly arrived processes during execution
                    processes.forEach(p => {
                        if (p.arrivalTime <= currentTime && 
                            !inQueue.has(p.pid) && 
                            !completed.includes(p.pid) &&
                            p.pid !== currentProcess.pid) {
                            queue.push(p);
                            inQueue.add(p.pid);
                        }
                    });

                    if (currentProcess.remainingTime === 0) {
                        currentProcess.completionTime = currentTime;
                        currentProcess.turnaroundTime = currentProcess.completionTime - currentProcess.arrivalTime;
                        currentProcess.waitingTime = currentProcess.turnaroundTime - currentProcess.burstTime;
                        completed.push(currentProcess.pid);
                    } else {
                        queue.push(currentProcess);
                        inQueue.add(currentProcess.pid);
                    }
                }

                return { processes, ganttChart, totalTime: currentTime };
            }

            priorityScheduling() {
                const processes = [...this.processes];
                const ganttChart = [];
                const completed = [];
                let currentTime = 0;

                while (completed.length < processes.length) {
                    const availableProcesses = processes.filter(p => 
                        p.arrivalTime <= currentTime && !completed.includes(p.pid)
                    );

                    if (availableProcesses.length === 0) {
                        currentTime++;
                        continue;
                    }

                    const highestPriority = availableProcesses.reduce((min, p) => 
                        p.priority < min.priority ? p : min
                    );

                    highestPriority.startTime = currentTime;
                    highestPriority.completionTime = currentTime + highestPriority.burstTime;
                    highestPriority.turnaroundTime = highestPriority.completionTime - highestPriority.arrivalTime;
                    highestPriority.waitingTime = highestPriority.turnaroundTime - highestPriority.burstTime;
                    highestPriority.responseTime = highestPriority.startTime - highestPriority.arrivalTime;

                    ganttChart.push({
                        pid: highestPriority.pid,
                        startTime: currentTime,
                        endTime: highestPriority.completionTime
                    });

                    currentTime = highestPriority.completionTime;
                    completed.push(highestPriority.pid);
                }

                return { processes, ganttChart, totalTime: currentTime };
            }

            displayGanttChart(ganttChart) {
                const container = document.getElementById('gantt-chart');
                container.innerHTML = '';

                if (ganttChart.length === 0) return;

                // Find unique processes and max time for scaling
                const processes = [...new Set(ganttChart.map(g => g.pid))].sort((a, b) => a - b);
                const maxTime = Math.max(...ganttChart.map(g => g.endTime));
                const chartWidth = Math.max(600, maxTime * 40);
                
                // Create graph structure
                const graph = document.createElement('div');
                graph.className = 'gantt-graph';
                graph.style.width = chartWidth + 'px';
                graph.style.height = '250px';
                graph.style.position = 'relative';
                
                // Create Y-axis (processes)
                const yAxis = document.createElement('div');
                yAxis.className = 'gantt-y-axis';
                graph.appendChild(yAxis);
                
                // Create X-axis (time)
                const xAxis = document.createElement('div');
                xAxis.className = 'gantt-timeline';
                graph.appendChild(xAxis);
                
                // Add process labels
                processes.forEach((pid, index) => {
                    const label = document.createElement('div');
                    label.className = 'gantt-process-label';
                    label.textContent = `P${pid}`;
                    label.style.top = `${30 + index * 35}px`;
                    graph.appendChild(label);
                });
                
                // Add time labels and grid lines
                for (let time = 0; time <= maxTime; time++) {
                    const timeLabel = document.createElement('div');
                    timeLabel.className = 'gantt-time-label';
                    timeLabel.textContent = time;
                    timeLabel.style.left = `${70 + (time / maxTime) * (chartWidth - 90)}px`;
                    timeLabel.style.fontSize = '10px';
                    graph.appendChild(timeLabel);
                    
                    const gridLine = document.createElement('div');
                    gridLine.className = 'gantt-grid-line';
                    gridLine.style.left = `${70 + (time / maxTime) * (chartWidth - 90)}px`;
                    graph.appendChild(gridLine);
                }
                
                container.appendChild(graph);
                
                // Animate process bars with 1-second delay
                this.animateGanttChart(ganttChart, processes, maxTime, chartWidth, graph);
            }
            
            animateGanttChart(ganttChart, processes, maxTime, chartWidth, graph) {
                let currentIndex = 0;
                
                const animateBar = () => {
                    if (currentIndex >= ganttChart.length) {
                        // Animation complete
                        return;
                    }
                    
                    const segment = ganttChart[currentIndex];
                    const processIndex = processes.indexOf(segment.pid);
                    const bar = document.createElement('div');
                    bar.className = `gantt-process-bar process-${(segment.pid % 8) + 1}`;
                    
                    const startX = 70 + (segment.startTime / maxTime) * (chartWidth - 90);
                    const width = ((segment.endTime - segment.startTime) / maxTime) * (chartWidth - 90);
                    
                    bar.style.left = `${startX}px`;
                    bar.style.top = `${30 + processIndex * 35}px`;
                    bar.style.width = `${width}px`;
                    bar.innerHTML = `P${segment.pid} (${segment.startTime}-${segment.endTime})`;
                    bar.title = `Process P${segment.pid}: ${segment.startTime}-${segment.endTime}`;
                    
                    // Add entrance animation
                    bar.style.opacity = '0';
                    bar.style.transform = 'scaleX(0)';
                    bar.style.transformOrigin = 'left center';
                    bar.style.transition = 'all 0.5s ease-in-out';
                    
                    graph.appendChild(bar);
                    
                    // Trigger animation
                    setTimeout(() => {
                        bar.style.opacity = '1';
                        bar.style.transform = 'scaleX(1)';
                    }, 50);
                    
                    currentIndex++;
                    
                    // Continue to next bar after 1 second
                    setTimeout(animateBar, 1000);
                };
                
                // Start animation
                animateBar();
            }

            displayResults(processes) {
                const tbody = document.getElementById('results-tbody');
                tbody.innerHTML = '';

                // Sort processes by PID for consistent display
                const sortedProcesses = [...processes].sort((a, b) => a.pid - b.pid);

                sortedProcesses.forEach(process => {
                    const row = document.createElement('tr');
                    row.innerHTML = `
                        <td>P${process.pid}</td>
                        <td>${process.startTime}</td>
                        <td>${process.completionTime}</td>
                        <td>${process.turnaroundTime}</td>
                        <td>${process.waitingTime}</td>
                        <td>${process.responseTime}</td>
                    `;
                    tbody.appendChild(row);
                });

                // Add average row
                const avgTurnaroundTime = (processes.reduce((sum, p) => sum + p.turnaroundTime, 0) / processes.length).toFixed(2);
                const avgWaitingTime = (processes.reduce((sum, p) => sum + p.waitingTime, 0) / processes.length).toFixed(2);
                const avgResponseTime = (processes.reduce((sum, p) => sum + p.responseTime, 0) / processes.length).toFixed(2);

                const avgRow = document.createElement('tr');
                avgRow.style.backgroundColor = 'rgba(76, 175, 80, 0.2)';
                avgRow.style.fontWeight = 'bold';
                avgRow.innerHTML = `
                    <td>Average</td>
                    <td>-</td>
                    <td>-</td>
                    <td>${avgTurnaroundTime}</td>
                    <td>${avgWaitingTime}</td>
                    <td>${avgResponseTime}</td>
                `;
                tbody.appendChild(avgRow);
            }

            calculateMetrics(processes, totalTime) {
                const totalBurstTime = processes.reduce((sum, p) => sum + p.burstTime, 0);
                const avgTurnaroundTime = (processes.reduce((sum, p) => sum + p.turnaroundTime, 0) / processes.length).toFixed(2);
                const avgWaitingTime = (processes.reduce((sum, p) => sum + p.waitingTime, 0) / processes.length).toFixed(2);
                const avgResponseTime = (processes.reduce((sum, p) => sum + p.responseTime, 0) / processes.length).toFixed(2);
                
                const cpuUtilization = ((totalBurstTime / totalTime) * 100).toFixed(2);
                const throughput = (processes.length / totalTime).toFixed(3);

                document.getElementById('cpu-utilization').textContent = `${cpuUtilization}%`;
                document.getElementById('throughput').textContent = `${throughput} processes/unit time`;
                
                // Add metrics summary display
                const metricsDiv = document.getElementById('cpu-metrics');
                
                // Remove existing average metrics if any
                const existingAvgMetrics = metricsDiv.querySelectorAll('.avg-metric');
                existingAvgMetrics.forEach(metric => metric.remove());
                
                // Add average metrics
                const avgMetrics = [
                    { label: 'Avg Turnaround Time:', value: `${avgTurnaroundTime} units` },
                    { label: 'Avg Waiting Time:', value: `${avgWaitingTime} units` },
                    { label: 'Avg Response Time:', value: `${avgResponseTime} units` }
                ];
                
                avgMetrics.forEach(metricData => {
                    const metric = document.createElement('div');
                    metric.className = 'metric avg-metric';
                    metric.innerHTML = `
                        <span class="metric-label">${metricData.label}</span>
                        <span>${metricData.value}</span>
                    `;
                    metricsDiv.appendChild(metric);
                });
            }

            clearCPU() {
                this.processes = [];
                this.nextPid = 1;
                this.updateProcessTable();
                document.getElementById('gantt-chart').innerHTML = '';
                document.getElementById('results-tbody').innerHTML = '';
                document.getElementById('cpu-utilization').textContent = '-';
                document.getElementById('throughput').textContent = '-';
                
                // Remove existing average metrics
                const metricsDiv = document.getElementById('cpu-metrics');
                const existingAvgMetrics = metricsDiv.querySelectorAll('.avg-metric');
                existingAvgMetrics.forEach(metric => metric.remove());
                
                this.clearInputs();
            }

            simulateDisk() {
                const head = parseInt(document.getElementById('head-position').value);
                const requestInput = document.getElementById('request-queue').value;
                const diskSize = parseInt(document.getElementById('disk-size').value);

                if (!requestInput.trim()) {
                    alert('Please enter request queue');
                    return;
                }

                const requests = requestInput.split(',').map(r => parseInt(r.trim())).filter(r => !isNaN(r));
                
                if (requests.length === 0) {
                    alert('Please enter valid request numbers');
                    return;
                }

                const algorithm = document.getElementById('disk-algorithm').value;
                let result;

                switch (algorithm) {
                    case 'scan':
                        result = this.scanScheduling(head, requests, diskSize);
                        break;
                    case 'cscan':
                        result = this.cscanScheduling(head, requests, diskSize);
                        break;
                    case 'look':
                        result = this.lookScheduling(head, requests, diskSize);
                        break;
                    case 'clook':
                        result = this.clookScheduling(head, requests, diskSize);
                        break;
                    default:
                        alert('Please select a valid algorithm');
                        return;
                }

                this.animateDiskMovement(result.sequence, result.totalMovement);
            }

            scanScheduling(head, requests, diskSize) {
                const sequence = [head];
                let totalMovement = 0;
                let currentPos = head;
                
                // Separate requests into left and right of head
                const leftRequests = requests.filter(r => r < head).sort((a, b) => b - a);
                const rightRequests = requests.filter(r => r >= head).sort((a, b) => a - b);
                
                // Move right first (towards higher tracks)
                for (const request of rightRequests) {
                    totalMovement += Math.abs(currentPos - request);
                    currentPos = request;
                    sequence.push(request);
                }
                
                // Move to end of disk if there were right requests
                if (rightRequests.length > 0) {
                    totalMovement += Math.abs(currentPos - (diskSize - 1));
                    currentPos = diskSize - 1;
                    sequence.push(diskSize - 1);
                }
                
                // Move left (towards lower tracks)
                for (const request of leftRequests) {
                    totalMovement += Math.abs(currentPos - request);
                    currentPos = request;
                    sequence.push(request);
                }
                
                return { sequence, totalMovement };
            }

            cscanScheduling(head, requests, diskSize) {
                const sequence = [head];
                let totalMovement = 0;
                let currentPos = head;
                
                // Separate requests into left and right of head
                const leftRequests = requests.filter(r => r < head).sort((a, b) => a - b);
                const rightRequests = requests.filter(r => r >= head).sort((a, b) => a - b);
                
                // Move right first (towards higher tracks)
                for (const request of rightRequests) {
                    totalMovement += Math.abs(currentPos - request);
                    currentPos = request;
                    sequence.push(request);
                }
                
                // Move to end of disk if there were right requests
                if (rightRequests.length > 0) {
                    totalMovement += Math.abs(currentPos - (diskSize - 1));
                    currentPos = diskSize - 1;
                    sequence.push(diskSize - 1);
                }
                
                // Jump to beginning of disk if there are left requests
                if (leftRequests.length > 0) {
                    totalMovement += Math.abs(currentPos - 0);
                    currentPos = 0;
                    sequence.push(0);
                    
                    // Service left requests
                    for (const request of leftRequests) {
                        totalMovement += Math.abs(currentPos - request);
                        currentPos = request;
                        sequence.push(request);
                    }
                }
                
                return { sequence, totalMovement };
            }

            lookScheduling(head, requests, diskSize) {
                const sequence = [head];
                let totalMovement = 0;
                let currentPos = head;
                
                // Separate requests into left and right of head
                const leftRequests = requests.filter(r => r < head).sort((a, b) => b - a);
                const rightRequests = requests.filter(r => r >= head).sort((a, b) => a - b);
                
                // Move right first (towards higher tracks)
                for (const request of rightRequests) {
                    totalMovement += Math.abs(currentPos - request);
                    currentPos = request;
                    sequence.push(request);
                }
                
                // Move left (towards lower tracks)
                for (const request of leftRequests) {
                    totalMovement += Math.abs(currentPos - request);
                    currentPos = request;
                    sequence.push(request);
                }
                
                return { sequence, totalMovement };
            }

            clookScheduling(head, requests, diskSize) {
                const sequence = [head];
                let totalMovement = 0;
                let currentPos = head;
                
                // Separate requests into left and right of head
                const leftRequests = requests.filter(r => r < head).sort((a, b) => a - b);
                const rightRequests = requests.filter(r => r >= head).sort((a, b) => a - b);
                
                // Move right first (towards higher tracks)
                for (const request of rightRequests) {
                    totalMovement += Math.abs(currentPos - request);
                    currentPos = request;
                    sequence.push(request);
                }
                
                // Jump to leftmost request if there are left requests
                if (leftRequests.length > 0) {
                    totalMovement += Math.abs(currentPos - leftRequests[0]);
                    currentPos = leftRequests[0];
                    sequence.push(leftRequests[0]);
                    
                    // Service remaining left requests
                    for (let i = 1; i < leftRequests.length; i++) {
                        totalMovement += Math.abs(currentPos - leftRequests[i]);
                        currentPos = leftRequests[i];
                        sequence.push(leftRequests[i]);
                    }
                }
                
                return { sequence, totalMovement };
            }

            animateDiskMovement(sequence, totalMovement) {
                const container = document.getElementById('disk-track');
                const seekSequenceDiv = document.getElementById('seek-sequence');
                
                container.innerHTML = '';
                seekSequenceDiv.innerHTML = '';
                
                document.getElementById('total-movement').textContent = `${totalMovement} tracks`;
                document.getElementById('current-position').textContent = sequence[0];
                
                if (sequence.length === 0) return;
                
                this.createDiskGraph(container, sequence);
                this.animatePointerMovement(sequence, 0);
            }
            
            createDiskGraph(container, sequence) {
                const maxPos = Math.max(...sequence);
                const graphWidth = Math.max(800, container.offsetWidth || 800);
                const graphHeight = 400;
                
                // Create graph element
                const graph = document.createElement('div');
                graph.className = 'disk-graph';
                graph.style.width = graphWidth + 'px';
                graph.style.height = graphHeight + 'px';
                
                // Create grid lines and time labels
                const timeStepHeight = (graphHeight - 80) / (sequence.length - 1);
                
                for (let i = 0; i < sequence.length; i++) {
                    const y = 40 + i * timeStepHeight;
                    
                    // Horizontal grid line
                    const gridLine = document.createElement('div');
                    gridLine.style.position = 'absolute';
                    gridLine.style.left = '60px';
                    gridLine.style.right = '40px';
                    gridLine.style.top = y + 'px';
                    gridLine.style.height = '1px';
                    gridLine.style.backgroundColor = 'rgba(255, 255, 255, 0.2)';
                    graph.appendChild(gridLine);
                    
                    // Time step label
                    const timeLabel = document.createElement('div');
                    timeLabel.style.position = 'absolute';
                    timeLabel.style.left = '10px';
                    timeLabel.style.top = (y - 10) + 'px';
                    timeLabel.style.color = '#b0b0b0';
                    timeLabel.style.fontSize = '12px';
                    timeLabel.style.fontWeight = '500';
                    timeLabel.textContent = `T${i}`;
                    graph.appendChild(timeLabel);
                }
                
                // Add track position scale at bottom
                const scaleY = graphHeight - 20;
                for (let pos = 0; pos <= maxPos; pos += Math.max(10, Math.floor(maxPos / 10))) {
                    const x = 60 + (pos / maxPos) * (graphWidth - 100);
                    
                    // Scale mark
                    const scaleMark = document.createElement('div');
                    scaleMark.style.position = 'absolute';
                    scaleMark.style.left = x + 'px';
                    scaleMark.style.top = scaleY + 'px';
                    scaleMark.style.width = '1px';
                    scaleMark.style.height = '10px';
                    scaleMark.style.backgroundColor = '#4CAF50';
                    graph.appendChild(scaleMark);
                    
                    // Scale label
                    const scaleLabel = document.createElement('div');
                    scaleLabel.style.position = 'absolute';
                    scaleLabel.style.left = (x - 10) + 'px';
                    scaleLabel.style.top = (scaleY + 12) + 'px';
                    scaleLabel.style.color = '#b0b0b0';
                    scaleLabel.style.fontSize = '10px';
                    scaleLabel.style.textAlign = 'center';
                    scaleLabel.style.width = '20px';
                    scaleLabel.textContent = pos;
                    graph.appendChild(scaleLabel);
                }
                
                // Add position markers for each step in sequence
                sequence.forEach((pos, index) => {
                    const x = 60 + (pos / maxPos) * (graphWidth - 100);
                    const y = 40 + index * timeStepHeight;
                    
                    // Position marker
                    const marker = document.createElement('div');
                    marker.className = 'disk-position';
                    if (index === 0) marker.classList.add('head');
                    marker.style.left = x + 'px';
                    marker.style.top = y + 'px';
                    marker.title = `Step ${index}: Position ${pos}`;
                    marker.setAttribute('data-step', index);
                    graph.appendChild(marker);
                    
                    // Position value label
                    const label = document.createElement('div');
                    label.style.position = 'absolute';
                    label.style.left = (x + 20) + 'px';
                    label.style.top = (y - 8) + 'px';
                    label.style.color = '#4CAF50';
                    label.style.fontSize = '12px';
                    label.style.fontWeight = '600';
                    label.style.backgroundColor = 'rgba(76, 175, 80, 0.2)';
                    label.style.padding = '2px 6px';
                    label.style.borderRadius = '4px';
                    label.style.border = '1px solid #4CAF50';
                    label.textContent = pos;
                    graph.appendChild(label);
                    
                    // Draw connection line to next position
                    if (index < sequence.length - 1) {
                        const nextX = 60 + (sequence[index + 1] / maxPos) * (graphWidth - 100);
                        const nextY = 40 + (index + 1) * timeStepHeight;
                        
                        this.drawConnectingLine(graph, x, y, nextX, nextY, index);
                    }
                });
                
                container.appendChild(graph);
            }
            
            drawConnectingLine(graph, x1, y1, x2, y2, stepIndex) {
                const line = document.createElement('div');
                line.className = 'disk-connection-line';
                
                const length = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
                const angle = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
                
                line.style.position = 'absolute';
                line.style.left = x1 + 'px';
                line.style.top = y1 + 'px';
                line.style.width = length + 'px';
                line.style.height = '3px';
                line.style.background = 'linear-gradient(90deg, #4CAF50, #81C784)';
                line.style.transformOrigin = '0 50%';
                line.style.transform = `rotate(${angle}deg)`;
                line.style.borderRadius = '2px';
                line.style.zIndex = '5';
                line.style.opacity = '0';
                line.style.transition = 'opacity 0.5s ease-in-out';
                line.setAttribute('data-step', stepIndex);
                
                graph.appendChild(line);
            }
            
            animatePointerMovement(sequence, currentIndex) {
                if (currentIndex >= sequence.length) {
                    return;
                }
                
                // Update current position display
                document.getElementById('current-position').textContent = sequence[currentIndex];
                
                // Highlight current position
                const positions = document.querySelectorAll('.disk-position');
                positions.forEach((pos, index) => {
                    pos.classList.remove('current');
                    if (index === currentIndex) {
                        pos.classList.add('current');
                    }
                });
                
                // Show connecting line to this step
                if (currentIndex > 0) {
                    const lines = document.querySelectorAll('.disk-connection-line');
                    const currentLine = lines[currentIndex - 1];
                    if (currentLine) {
                        currentLine.style.opacity = '1';
                    }
                }
                
                // Update seek sequence display
                const seekSequenceDiv = document.getElementById('seek-sequence');
                const step = document.createElement('span');
                step.className = 'sequence-step';
                step.textContent = sequence[currentIndex];
                seekSequenceDiv.appendChild(step);
                
                if (currentIndex < sequence.length - 1) {
                    const arrow = document.createElement('span');
                    arrow.className = 'sequence-arrow';
                    arrow.textContent = ' → ';
                    seekSequenceDiv.appendChild(arrow);
                }
                
                // Continue animation after 1 second
                setTimeout(() => {
                    this.animatePointerMovement(sequence, currentIndex + 1);
                }, 1000);
            }

            clearDisk() {
                document.getElementById('disk-track').innerHTML = '';
                document.getElementById('seek-sequence').innerHTML = '';
                document.getElementById('total-movement').textContent = '-';
                document.getElementById('current-position').textContent = '-';
                
                // Reset input values to defaults
                document.getElementById('head-position').value = '50';
                document.getElementById('request-queue').value = '98,183,37,122,14,124,65,67';
                document.getElementById('disk-size').value = '200';
            }
        }

        // Initialize the scheduling visualizer
        const scheduler = new SchedulingVisualizer();