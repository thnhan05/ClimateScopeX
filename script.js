document.addEventListener("DOMContentLoaded", () => {
    // 1. INIT ICONS
    try {
        if (window.lucide) lucide.createIcons();
    } catch(err) {
        console.warn("Lucide icons could not be loaded", err);
    }

    // 2. REAL-TIME CLOCK
    const clockEl = document.getElementById("realtime-clock");
    if(clockEl) {
        setInterval(() => {
            const now = new Date();
            clockEl.innerText = now.toLocaleTimeString('en-US', { hour12: false });
        }, 1000);
    }

    // Generic Number Animator
    function animateValueUI(el, newValue, suffix) {
        if(!el) return;
        el.innerText = newValue + suffix;
        el.style.color = 'var(--brand-green)';
        el.style.transform = 'scale(1.05)';
        setTimeout(() => {
            el.style.color = 'var(--text-primary)';
            el.style.transform = 'scale(1)';
        }, 500);
    }

    // 3. SPA VIEW TOGGLING
    const navItems = document.querySelectorAll('.nav-item');
    const views = document.querySelectorAll('.view-section');

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            if(item.classList.contains('active')) return;

            // Remove active from all nav items
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');

            const targetId = item.getAttribute('data-target');
            const targetView = document.getElementById(targetId);
            const currentView = document.querySelector('.view-section.active');

            if(currentView) {
                // Crossfade out current
                currentView.classList.remove('active');
                currentView.classList.add('fading-out');

                setTimeout(() => {
                    currentView.classList.remove('fading-out');
                    // Fade in new
                    targetView.classList.add('active');
                    // Trigger plots resize so they fit correctly when display:block happens
                    setTimeout(() => {
                        window.dispatchEvent(new Event('resize'));
                    }, 50);
                }, 200); // Wait for the fade out animation to finish
            } else {
                targetView.classList.add('active');
                setTimeout(() => {
                    window.dispatchEvent(new Event('resize'));
                }, 50);
            }
        });
    });

    // 4. SIMULATED ENVIRONMENTAL DATA STREAM
    const valSolar = document.getElementById("val-solar-rad");
    const valTemp = document.getElementById("val-temp");
    const valHum = document.getElementById("val-hum");
    const valWind = document.getElementById("val-wind");
    
    setInterval(() => {
        const solar = (800 + Math.random() * 100).toFixed(0);
        const temp = (30 + Math.random() * 5).toFixed(1);
        const hum = (60 + Math.random() * 10).toFixed(1);
        const wind = (3 + Math.random() * 3).toFixed(1);
        
        animateValueUI(valSolar, solar, " W/m²");
        animateValueUI(valTemp, temp, " °C");
        animateValueUI(valHum, hum, " %");
        animateValueUI(valWind, wind, " m/s");
    }, 4500);

    // 5. PEST MAP HOTSPOTS LOGIC (Dual maps)
    const mapContainers = document.querySelectorAll("#hotspot-container, #mini-hotspot-container");
    const badge = document.getElementById("pest-alert-badge");
    const threatList = document.getElementById("threat-list");

    const threats = [
        { name: "Spodoptera Frugiperda", zone: "Zone B", prob: 84, type: "danger" },
        { name: "Aphidoidea", zone: "Zone A", prob: 45, type: "warning" },
        { name: "Helicoverpa Armigera", zone: "Zone C", prob: 12, type: "safe" }
    ];

    function updatePests() {
        mapContainers.forEach(container => {
            if(!container) return;
            container.innerHTML = '';
            const count = Math.floor(Math.random() * 4) + 1;
            let isHigh = false;
            
            for(let i=0; i<count; i++) {
                const dot = document.createElement("div");
                dot.classList.add("hotspot");
                dot.style.top = (10 + Math.random() * 80) + "%";
                dot.style.left = (10 + Math.random() * 80) + "%";
                
                const severity = Math.random();
                if (severity > 0.8) {
                    dot.style.background = "var(--accent-red)";
                    isHigh = true;
                } else if (severity > 0.4) {
                    dot.style.background = "var(--accent-orange)";
                } else {
                    dot.style.background = "var(--accent-yellow)";
                }
                container.appendChild(dot);
            }

            if(container.id === 'hotspot-container') {
                if(badge) {
                    badge.className = isHigh ? "badge danger" : "badge warning";
                    badge.innerText = isHigh ? "High Risk Detected" : "Clear / Monitoring";
                }
                if(document.getElementById("kpi-alerts")) {
                    document.getElementById("kpi-alerts").innerText = isHigh ? "3 Alerts" : (count + " Warnings");
                }
            }
        });

        if(threatList) {
            threatList.innerHTML = '';
            let isHigh = false;
            threats.forEach(t => {
                // Shuffle probabilities slightly
                let prob = t.prob + Math.floor((Math.random() * 10) - 5);
                if (prob > 100) prob = 100;
                let cClass = prob > 70 ? "danger" : (prob > 30 ? "warning" : "safe");
                if (prob > 70) isHigh = true;
                threatList.innerHTML += `
                    <div class="threat-item ${cClass}">
                        <i data-lucide="bug"></i>
                        <div><h4>${t.name}</h4><p>Probability: ${prob}% - ${t.zone}</p></div>
                    </div>
                `;
            });
            if(window.lucide) lucide.createIcons();
            if(document.getElementById("kpi-health")) {
                document.getElementById("kpi-health").innerText = isHigh ? "84%" : "96%";
                document.getElementById("kpi-health").className = isHigh ? "text-warning" : "text-green";
            }
        }
    }
    updatePests();
    setInterval(updatePests, 6000);

    // 6. BATTERY AND SOIL UPDATES
    const battLevel = document.getElementById("battery-level");
    const battPct = document.getElementById("batt-pct");
    const solarEff = document.getElementById("solar-eff");
    
    let batteryCharge = 78;
    setInterval(() => {
        batteryCharge += 0.5;
        if (batteryCharge > 100) batteryCharge = 78;
        if(battLevel) battLevel.style.height = `${batteryCharge}%`;
        if(battPct) battPct.innerText = `${Math.floor(batteryCharge)}%`;
        if(solarEff) solarEff.innerText = `${(92 + Math.random()*5).toFixed(1)}%`;
        if(document.getElementById("kpi-power")) {
            document.getElementById("kpi-power").innerText = batteryCharge > 90 ? "Peak Output" : "Charging";
        }
    }, 4000);

    const soilRec = document.getElementById("soil-rec");
    setInterval(() => {
        const moist = Math.floor(45 + Math.random() * 8);
        document.getElementById("soil-moist-bar").style.width = moist + "%";
        document.getElementById("soil-moist-val").innerText = moist + "%";
        
        const nScore = Math.floor(80 + Math.random() * 10);
        document.getElementById("soil-n-bar").style.width = nScore + "%";
        document.getElementById("soil-n-val").innerText = nScore + "%";
        
        const pScore = Math.floor(55 + Math.random() * 12);
        document.getElementById("soil-p-bar").style.width = pScore + "%";
        document.getElementById("soil-p-val").innerText = pScore + "%";

        const kScore = Math.floor(65 + Math.random() * 15);
        document.getElementById("soil-k-bar").style.width = kScore + "%";
        document.getElementById("soil-k-val").innerText = kScore + "%";

        if(soilRec) {
            if (moist < 47) {
                soilRec.innerHTML = `<i data-lucide="droplets"></i> <span style="color:var(--accent-orange)">AI: Moisture dropping. Activated Drip Node B.</span>`;
                document.getElementById("irr-b").classList.add("active");
                document.getElementById("irr-a").classList.remove("active");
            } else {
                soilRec.innerHTML = `<i data-lucide="check-circle"></i> <span>AI: Optimal moisture. Irrigation on standby.</span>`;
                document.getElementById("irr-b").classList.remove("active");
                document.getElementById("irr-a").classList.add("active");
            }
            if(window.lucide) lucide.createIcons();
        }
    }, 7000);

    // 7. AI FEED PANEL (Dual Feeds)
    const aiFeedMain = document.getElementById("ai-feed-main");
    const aiFeedMini = document.getElementById("ai-feed-mini");
    const aiMessages = [
        { type: "urgent", text: "NIR satellite sweep confirms Spodoptera frugiperda larvae in Zone B. Bio-pesticide drone deployed." },
        { type: "info", text: "Solar array functioning at peak efficiency (98.2%). Battery at optimal charge rate." },
        { type: "warning", text: "Thermal shock predicted at 14:00 today. Adjusting shading nets to 75% coverage asynchronously." },
        { type: "info", text: "Sub-surface irrigation cycle completed successfully. Saved 12% water compared to standard baseline." },
        { type: "urgent", text: "Nitrogen deficiency suspected in Sector D based on spectral pattern. Micro-dosing recommended." },
        { type: "info", text: "Wind speed stabilized below 5 m/s. Safe window for automated aerial monitoring confirmed." },
        { type: "safe", text: "Season yield prediction recalibrated. Expected output increased by 2.4%." }
    ];
    let msgIndex = 0;
    
    function addAIMessage() {
        const msg = aiMessages[msgIndex];
        const time = new Date().toLocaleTimeString('en-US', { hour12: false });
        
        const htmlContent = `<span class="ai-timestamp">[${time}] SYSTEM LOG</span>${msg.text}`;
        
        if(aiFeedMain) {
            const el1 = document.createElement("div");
            el1.className = `ai-msg ${msg.type}`;
            el1.innerHTML = htmlContent;
            aiFeedMain.prepend(el1);
            if(aiFeedMain.children.length > 8) aiFeedMain.removeChild(aiFeedMain.lastChild);
        }

        if(aiFeedMini) {
            const el2 = document.createElement("div");
            el2.className = `ai-msg ${msg.type}`;
            el2.innerHTML = htmlContent;
            aiFeedMini.prepend(el2);
            if(aiFeedMini.children.length > 3) aiFeedMini.removeChild(aiFeedMini.lastChild);
        }
        
        msgIndex = (msgIndex + 1) % aiMessages.length;
    }
    
    addAIMessage();
    setInterval(addAIMessage, 6500);

    // 8. PLOTLY CHARTS CONFIGURATION
    const layoutBase = {
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        font: { family: 'Plus Jakarta Sans', color: '#4b5563' },
        margin: { t: 20, r: 20, b: 40, l: 40 },
        legend: { orientation: 'h', x: 0, y: 1.15, font: {size: 11} },
        xaxis: { showgrid: false, fixedrange: true },
        yaxis: { gridcolor: 'rgba(46, 125, 50, 0.08)', fixedrange: true }
    };
    const config = { responsive: true, displayModeBar: false };

    const initCharts = () => {
        if(!window.Plotly) return;

        // Chart 1: Seasonal Yield
        if (document.getElementById('season-chart')) {
            const xDataSeason = ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4', 'Wk 5', 'Wk 6', 'Wk 7', 'Wk 8'];
            const trace1 = { x: xDataSeason, y: [10, 25, 40, 65, 80, 95, 110, 130], name: 'AI Yield Predict', type: 'scatter', mode: 'lines', line: { color: 'rgba(129, 199, 132, 0.6)', width: 3, dash: 'dot' }, fill: 'tozeroy', fillcolor: 'rgba(129, 199, 132, 0.15)' };
            const trace2 = { x: xDataSeason, y: [9, 23, 42, 63, null, null, null, null], name: 'Actual Metric', type: 'scatter', mode: 'lines+markers', line: { color: '#2e7d32', width: 4 }, marker: { size: 8, color: '#2e7d32', line: {width: 2, color: '#fff'} } };
            Plotly.newPlot('season-chart', [trace1, trace2], {...layoutBase, yaxis: {...layoutBase.yaxis, title: 'Growth Index'}}, config);
        }

        // Chart 2: Env 24h Trend
        if (document.getElementById('env-chart')) {
            const xEnv = ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '24:00'];
            const yTempTr = [22, 20, 26, 34, 32, 26, 23];
            const yHumTr = [80, 85, 75, 55, 60, 70, 78];
            const tr1 = { x: xEnv, y: yTempTr, name: 'Temperature (°C)', type: 'scatter', line: {color: '#d97706', width: 3} };
            const tr2 = { x: xEnv, y: yHumTr, name: 'Humidity (%)', type: 'scatter', yaxis: 'y2', line: {color: '#4db6ac', width: 3} };
            const envLayout = {
                ...layoutBase,
                yaxis: { ...layoutBase.yaxis, title: 'Temp' },
                yaxis2: { overlaying: 'y', side: 'right', showgrid:false, title: 'Hum %', tickfont: {color: '#4db6ac'}, titlefont: {color: '#4db6ac'} }
            };
            Plotly.newPlot('env-chart', [tr1, tr2], envLayout, config);
        }

        // Chart 3: Solar Gen
        if (document.getElementById('solar-chart')) {
            const xSolar = ['06:00', '09:00', '12:00', '15:00', '18:00'];
            const tGen = { x: xSolar, y: [100, 450, 920, 600, 150], name: 'Gen (W)', type: 'bar', marker: {color: '#66bb6a'} };
            const tCons = { x: xSolar, y: [200, 300, 400, 350, 250], name: 'Usage (W)', type: 'scatter', line: {color: '#e53935', width: 4} };
            Plotly.newPlot('solar-chart', [tGen, tCons], {...layoutBase, yaxis: {...layoutBase.yaxis, title: 'Power (Watts)'}}, config);
        }

        // Handle resizing globally for all charts
        window.addEventListener('resize', () => {
            if(document.getElementById('season-chart')) Plotly.Plots.resize('season-chart');
            if(document.getElementById('env-chart')) Plotly.Plots.resize('env-chart');
            if(document.getElementById('solar-chart')) Plotly.Plots.resize('solar-chart');
        });
    };
    
    // slight delay to ensure the DOM layout is stable with CSS
    setTimeout(initCharts, 800);
});
