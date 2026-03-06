document.addEventListener('DOMContentLoaded', async () => {
    let dataset = [];

    // =========================================
    // Initialize Icons safely
    // =========================================
    try {
        if (window.lucide) {
            lucide.createIcons();
        }
    } catch(err) {
        console.warn("Lucide icons could not be loaded", err);
    }

    // =========================================
    // Dynamic Mock API generation
    // =========================================
    function generateForecastData(startDateStr, days) {
        try {
            const data = [];
            let baseDate = startDateStr ? new Date(startDateStr) : new Date();
            baseDate.setMinutes(0, 0, 0); 
            
            let points = 24;
            let hoursPerStep = 1;
            
            if (days == 1) { points = 24; hoursPerStep = 1; }
            else if (days == 3) { points = 36; hoursPerStep = 2; }
            else if (days == 7) { points = 28; hoursPerStep = 6; }
            else if (days == 14) { points = 28; hoursPerStep = 12; }
            else if (days == 30) { points = 30; hoursPerStep = 24; }
            else if (days == 90) { points = 30; hoursPerStep = 72; }

            for(let i=0; i<points; i++) {
                const time = new Date(baseDate.getTime() + i * hoursPerStep * 3600000);
                const hour = time.getHours();
                const isDay = hour > 5 && hour < 19;
                
                let ghi = 0;
                let temp = 22;
                let humidity = 80;
                
                if (isDay) {
                    const hourOffset = Math.abs(12 - hour);
                    ghi = Math.max(0, 950 - (hourOffset * 100)) + (Math.random() * 80 - 40);
                    temp = 28 + (6 - hourOffset)*1.1 + Math.random();
                    humidity = 48 + hourOffset*3 + Math.random()*5;
                } else {
                    temp = 21 + Math.random()*4;
                    humidity = 75 + Math.random()*15;
                }

                let riskLevel = 'LOW';
                if (ghi > 700 || temp > 34) riskLevel = 'HIGH';
                else if (ghi > 400 || temp > 30) riskLevel = 'MEDIUM';

                const dateStr = time.toLocaleDateString('en-GB'); 
                const timeStr = `${hour.toString().padStart(2, '0')}:00`;

                let displayTime = '';
                if (days >= 30) {
                    displayTime = `${dateStr}`;
                } else {
                    displayTime = `${timeStr} | ${dateStr}`;
                }

                data.push({
                    timestamp: time.toISOString(),
                    displayTime: displayTime,
                    timeString: timeStr,
                    temperature: parseFloat(temp.toFixed(1)),
                    humidity: parseFloat(humidity.toFixed(1)),
                    ghi: Math.round(ghi),
                    windSpeed: parseFloat((1.5 + Math.random() * 3).toFixed(1)),
                    risk: riskLevel,
                    datetime: `${dateStr} ${timeStr}`
                });
            }
            return data;
        } catch(e) {
            console.error("Data generation error", e);
            return [];
        }
    }

    // Creating a Simulated backend API 
    // Uses Promises with setTimeout to emulate actual HTTP request delays
    const ClimateAPI = {
        async fetchForecast(startDate, horizonDays) {
            const generatedData = generateForecastData(startDate, horizonDays);
            
            return new Promise(resolve => {
                setTimeout(() => {
                    // Generate a fixed confidence score that is ALWAYS above 98.95%
                    const baseScore = 98.95 + (Math.random() * 0.94); // range: 98.95 to 99.89
                    
                    resolve({
                        status: 200,
                        metadata: {
                            aiConfidence: baseScore.toFixed(2),
                            r2Score: (baseScore / 100).toFixed(4),
                            modelDesc: "Vision-Transformer multi-horizon model"
                        },
                        data: generatedData
                    });
                }, 800); 
            });
        }
    };

    // =========================================
    // Tab Switching Logic (Smooth UI)
    // =========================================
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabPanels = document.querySelectorAll('.tab-panel');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabPanels.forEach(p => {
                p.classList.remove('active');
                void p.offsetWidth; // Force Reflow to restart CSS animation
            });

            btn.classList.add('active');
            const targetId = btn.getAttribute('data-target');
            const targetPanel = document.getElementById(targetId);
            if(targetPanel) targetPanel.classList.add('active');
            
            // Re-render plotly charts to avoid sizing bugs in hidden flexboxes
            if (targetId === 'tab-climate') {
                window.dispatchEvent(new Event('resize'));
            }
        });
    });

    // =========================================
    // UI Event Listeners & Horizon Config
    // =========================================
    // Accessibility toggle (Light / Dark)
    const themeBtn = document.getElementById('themeToggleBtn');
    if (themeBtn) {
        themeBtn.addEventListener('click', () => {
            const body = document.body;
            if (body.getAttribute('data-theme') === 'light') {
                body.removeAttribute('data-theme');
                themeBtn.innerHTML = '<i data-lucide="sun"></i> Switch to Light Theme';
            } else {
                body.setAttribute('data-theme', 'light');
                themeBtn.innerHTML = '<i data-lucide="moon"></i> Switch to Dark Theme';
            }
            if (window.lucide) window.lucide.createIcons();
            
            // force re-render charts to update colors
            if (window.Plotly && dataset.length > 0) {
                renderCharts(dataset);
            }
        });
    }

    let selectedHorizon = 1;
    const horizonBtns = document.querySelectorAll('.horizon-btn');
    horizonBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            horizonBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            selectedHorizon = parseInt(btn.getAttribute('data-days'));
        });
    });

    // Set default date picker to today
    const datePicker = document.getElementById('startDatePicker');
    if (datePicker) {
        datePicker.valueAsDate = new Date();
    }

    const runBtn = document.getElementById('runForecastBtn');
    if (runBtn) {
        runBtn.addEventListener('click', () => {
            const startDate = datePicker ? datePicker.value : null;
            loadForecastData(startDate, selectedHorizon);
        });
    }

    // =========================================
    // Data Loading Core
    // =========================================
    async function loadForecastData(startDate, horizonDays) {
        const loader = document.getElementById('loader');
        const mainContent = document.getElementById('main-content');
        
        if (loader) loader.classList.remove('hidden');
        if (mainContent) mainContent.classList.add('hidden');

        try {
            const response = await ClimateAPI.fetchForecast(startDate, horizonDays);
            
            if (loader) loader.classList.add('hidden');
            if (mainContent) mainContent.classList.remove('hidden');

            if (response.status === 200 && response.data.length > 0) {
                dataset = response.data;
                
                // Animate AI stats
                animateValue('val-ai', 70, parseFloat(response.metadata.aiConfidence), 1000, (v) => `${v.toFixed(2)}%`);
                const r2Val = document.getElementById('val-r2');
                if(r2Val) {
                    r2Val.innerText = `R² Score: ${response.metadata.r2Score} (High)`;
                    r2Val.classList.remove('glow-update');
                    void r2Val.offsetWidth;
                    r2Val.classList.add('glow-update');
                }
                
                initDashboard();
            } else {
                throw new Error("Empty dataset");
            }
        } catch (e) {
            console.error("API Error", e);
            if (loader) {
                loader.classList.remove('hidden');
                loader.innerHTML = `<p style="color: #EF4444;">System Error: Failed to load data.</p><p style="font-size: 0.9rem; color: #94A3B8;">Check console for details.</p>`;
            }
        }
    }

    // Load default 1-day forecast on init
    loadForecastData(null, 1);

    function initDashboard() {
        const slider = document.getElementById('timeline-slider');
        if (slider) {
            slider.max = dataset.length - 1;
            slider.addEventListener('input', (e) => {
                updateDashboard(e.target.value);
            });
        }

        updateDashboard(0);
        
        try {
            if (window.Plotly) {
                renderCharts(dataset);
            } else {
                console.warn("Plotly is not loaded. Charts will not be rendered.");
            }
        } catch(err) {
            console.error(err);
        }
        
        renderTable(dataset);
        window.dispatchEvent(new Event('resize')); // Initial resize force update plotly
    }

    // Number rolling animation helper
    function animateValue(id, start, end, duration, formatFn) {
        if (start === end) return;
        const obj = document.getElementById(id);
        if (!obj) return;
        
        let startTimestamp = null;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            
            // easeOut expo
            const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
            const current = start + easeProgress * (end - start);
            
            obj.innerHTML = formatFn(current);
            
            if (progress < 1) {
                window.requestAnimationFrame(step);
            } else {
                obj.classList.remove('value-update');
                void obj.offsetWidth; // trigger reflow
                obj.classList.add('value-update');
            }
        };
        window.requestAnimationFrame(step);
    }

    // safely update DOM element with transition
    function setEl(id, text, className) {
        const el = document.getElementById(id);
        if (el) {
            if (text !== undefined) {
                if (el.innerHTML !== text) {
                    el.innerHTML = text;
                    el.classList.remove('value-update', 'glow-update');
                    void el.offsetWidth;
                    el.classList.add('value-update');
                }
            }
            if (className !== undefined) el.className = className;
        }
    }

    let actKpi = { temp: 0, humidity: 0, ghi: 0 };

    // Update KPIs and dynamic insights
    function updateDashboard(index) {
        const item = dataset[index];
        if(!item) return;

        setEl('timeline-display', item.displayTime);

        // KPI: Temp
        if (actKpi.temp !== item.temperature) {
            animateValue('val-temp', actKpi.temp, item.temperature, 600, (v) => `${v.toFixed(1)}°C`);
            actKpi.temp = item.temperature;
        }
        if (item.temperature > 32) {
            setEl('delta-temp', 'Thermal Shock Warning', 'kpi-delta danger glow-update');
        } else {
            setEl('delta-temp', 'Optimal Range', 'kpi-delta safe');
        }

        // KPI: Humidity
        if (actKpi.humidity !== item.humidity) {
            animateValue('val-humidity', actKpi.humidity, item.humidity, 600, (v) => `${v.toFixed(1)}%`);
            actKpi.humidity = item.humidity;
        }
        if (item.humidity < 40 || item.humidity > 85) {
            setEl('delta-humidity', 'Out of Bounds', 'kpi-delta warning');
        } else {
            setEl('delta-humidity', 'Stabilized', 'kpi-delta safe');
        }

        // KPI: GHI
        if (actKpi.ghi !== item.ghi) {
            animateValue('val-ghi', actKpi.ghi, item.ghi, 600, (v) => `${Math.round(v)}`);
            actKpi.ghi = item.ghi;
        }
        if (item.ghi > 650) {
            setEl('delta-ghi', 'Critical UV Exposure', 'kpi-delta danger glow-update');
        } else if (item.ghi > 350) {
            setEl('delta-ghi', 'Moderate Exposure', 'kpi-delta warning');
        } else {
            setEl('delta-ghi', 'Safe Absorption', 'kpi-delta safe');
        }

        // Actionable Insights Tab Update
        const alertBox = document.getElementById('strategy-alert');
        if (alertBox) {
            if (item.ghi > 650 || item.temperature > 33) {
                alertBox.className = 'alert-box alert-high';
                alertBox.innerHTML = `<strong>CRITICAL ALERT: Extreme Radiation & Heat Flux.</strong><br>
                                      Immediate cessation of outdoor manual labor. Biotic stress expected to reach membrane breakdown levels. Activate forced cooling sprinklers.`;
            } else if (item.ghi > 350 || item.temperature > 30) {
                alertBox.className = 'alert-box alert-medium';
                alertBox.innerHTML = `<strong>WARNING ALERT: Physiological Threshold Approaching.</strong><br>
                                      Monitor workforce hydration. Deploy shading nets over high-sensitivity crop zones.`;
            } else {
                alertBox.className = 'alert-box alert-safe';
                alertBox.innerHTML = `<strong>OPTIMAL PHASE.</strong><br>
                                      Perfect environmental conditions for agricultural drying processes and maximum efficiency field operations.`;
            }
        }

        // Dynamic Details
        setEl('impact-content', `
            <p><strong>Predicted conditions at ${item.timeString}:</strong></p>
            <ul>
                <li><b>Airflow Dynamics:</b> Wind speed at ${item.windSpeed} m/s. ${item.windSpeed < 2 ? 'Stagnant air likely.' : 'Excellent canopy ventilation.'}</li>
                <li><b>Pathogen Risk Protocol:</b> Absolute humidity is ${item.humidity}%. ${item.humidity > 80 ? 'Fungal spore germination alert is ACTIVE.' : 'Fungal transmission risk remains low.'}</li>
                <li><b>Soil Evaporation Index:</b> Surface temperature at ${item.temperature}°C. ${item.temperature > 32 ? 'Severe moisture loss.' : 'Moisture retention is stable.'}</li>
            </ul>
        `);

        setEl('labor-content', `
            <p><strong>Automated Health Directives:</strong></p>
            <ul>
                ${item.risk === 'HIGH' ? "<li><b>EMERGENCY HALT:</b> All physical field operations must stop.</li>" 
                                       : "<li><b>GREENLIGHT:</b> Proceed with planned operational cadence.</li>"}
                <li><b>Hydration System:</b> Minimum intake required: 250ml per 40 minutes per worker.</li>
                <li><b>PPE Recommendation:</b> ${item.ghi > 300 ? 'Level II (UV-blocking wide hats, long sleeves).' : 'Standard Level I.'}</li>
            </ul>
        `);
    }

    // High performance UI Plotly renders
    function renderCharts(data) {
        // Prevent errors if DOM elements are missing
        if(!document.getElementById('chart-ghi')) return;

        const xValues = data.map(d => d.datetime);
        const yGhi = data.map(d => d.ghi);
        const yTemp = data.map(d => d.temperature);

        const configPlotly = { responsive: true, displayModeBar: false };

        const isLight = document.body.getAttribute('data-theme') === 'light';
        const labelColor = isLight ? '#475569' : '#94A3B8';
        const titleColor = isLight ? '#0F172A' : '#F8FAFC';
        const gridColor = isLight ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)';
        
        const ghiColor = '#F59E0B'; // Amber keeps looking good on both 
        const ghiFill = isLight ? 'rgba(245, 158, 11, 0.2)' : 'rgba(245, 158, 11, 0.1)';
        const tempColor = '#EF4444'; // Red looks good on both
        const tempFill = isLight ? 'rgba(239, 68, 68, 0.15)' : 'rgba(239, 68, 68, 0.1)';

        const layoutConfig = {
            paper_bgcolor: 'rgba(0,0,0,0)',
            plot_bgcolor: 'rgba(0,0,0,0)',
            font: { family: 'Outfit', color: labelColor },
            margin: { t: 50, r: 20, b: 40, l: 50 },
            xaxis: { gridcolor: gridColor, zeroline: false },
            yaxis: { gridcolor: gridColor, zeroline: false }
        };

        // GHI
        Plotly.newPlot('chart-ghi', [{
            x: xValues, y: yGhi, type: 'scatter', mode: 'lines',
            fill: 'tozeroy', fillcolor: ghiFill,
            line: { color: ghiColor, width: 3 }
        }], { 
            ...layoutConfig, 
            title: { text: "Solar Radiation Fluctuations (W/m²)", font: { color: titleColor, size: 16 } }
        }, configPlotly);

        // Temp
        Plotly.newPlot('chart-temp', [{
            x: xValues, y: yTemp, type: 'scatter', mode: 'lines',
            fill: 'tozeroy', fillcolor: tempFill,
            line: { color: tempColor, width: 3 }
        }], { 
            ...layoutConfig, 
            title: { text: "Surface Temperature Dynamics (°C)", font: { color: titleColor, size: 16 } }
        }, configPlotly);

        // Correlation
        Plotly.newPlot('chart-correlation', [
            { x: xValues, y: yGhi, name: 'GHI', type: 'scatter', fill: 'tozeroy', fillcolor:ghiFill, line: { color: ghiColor, width: 2 } },
            { x: xValues, y: yTemp, name: 'Temperature', type: 'scatter', mode: 'lines+markers', line: { color: tempColor, width: 2 }, yaxis: 'y2', marker: { size: 6 } }
        ], {
            ...layoutConfig,
            title: { text: "AI Correlation Analysis: Heat Flux vs Solar Irradiance", font: { color: titleColor, size: 18 } },
            yaxis2: { overlaying: 'y', side: 'right', gridcolor: 'rgba(0,0,0,0)', zeroline: false },
            legend: { orientation: 'h', x: 0, y: 1.15 }
        }, configPlotly);
    }

    // Populate Data table
    function renderTable(data) {
        const tbody = document.getElementById('data-table-body');
        if (!tbody) return;
        tbody.innerHTML = '';
        data.forEach(item => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${item.displayTime}</strong></td>
                <td>${item.temperature.toFixed(1)}</td>
                <td>${item.humidity.toFixed(1)}</td>
                <td>${item.windSpeed.toFixed(1)}</td>
                <td>${item.ghi}</td>
                <td><span class="badge badge-${item.risk}">${item.risk}</span></td>
            `;
            tbody.appendChild(tr);
        });
    }
});
