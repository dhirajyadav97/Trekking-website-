class AnalyticsTracker {
    constructor() {
        this.dataKey = 'analytics_data';
        this.data = this.loadData();
        this.init();
    }

    loadData() {
        try {
            const data = localStorage.getItem(this.dataKey);
            return data ? JSON.parse(data) : {
                totalViews: 0,
                uniqueVisitors: new Set(),
                visits: [],
                referrers: {},
                timestamps: []
            };
        } catch {
            return { totalViews: 0, uniqueVisitors: new Set(), visits: [], referrers: {}, timestamps: [] };
        }
    }

    saveData() {
        localStorage.setItem(this.dataKey, JSON.stringify(this.data));
    }

    trackVisit() {
        const visitorId = this.getVisitorId();
        const now = Date.now();
        const referrer = document.referrer || 'Direct';
        
        // Track total views
        this.data.totalViews++;
        
        // Track unique visitors
        if (!this.data.uniqueVisitors.has(visitorId)) {
            this.data.uniqueVisitors.add(visitorId);
        }
        
        // Track visit
        this.data.visits.push({
            id: visitorId,
            timestamp: now,
            referrer: referrer,
            userAgent: navigator.userAgent.slice(0, 100)
        });
        
        // Track referrers
        this.data.referrers[referrer] = (this.data.referrers[referrer] || 0) + 1;
        
        // Track timestamps for chart
        this.data.timestamps.push(now);
        
        // Keep only last 100 visits
        if (this.data.visits.length > 100) {
            this.data.visits = this.data.visits.slice(-100);
        }
        
        this.saveData();
        this.updateDashboard();
    }

    getVisitorId() {
        let visitorId = localStorage.getItem('visitor_id');
        if (!visitorId) {
            visitorId = 'visitor_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
            localStorage.setItem('visitor_id', visitorId);
        }
        return visitorId;
    }

    init() {
        // Track current visit
        this.trackVisit();
        
        // Setup charts
        this.setupCharts();
        
        // Setup event listeners
        document.getElementById('exportData').addEventListener('click', () => this.exportData());
        document.getElementById('clearData').addEventListener('click', () => this.clearData());
        
        // Track page visibility for session time
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
                this.trackVisit();
            }
        });
    }

    updateDashboard() {
        document.getElementById('totalViews').textContent = this.data.totalViews.toLocaleString();
        document.getElementById('uniqueVisitors').textContent = this.data.uniqueVisitors.size.toLocaleString();
        
        // Calculate bounce rate (simplified)
        const bounceRate = this.data.visits.length > 0 ? 'N/A' : '0%';
        document.getElementById('bounceRate').textContent = bounceRate;
        
        this.updateRecentVisitors();
        this.updateCharts();
    }

    updateRecentVisitors() {
        const recent = document.getElementById('recentVisitors');
        const last10 = this.data.visits.slice(-10).reverse();
        
        recent.innerHTML = last10.map(visit => `
            <div class="visitor-item">
                <span>${new Date(visit.timestamp).toLocaleString()}</span>
                <span>${visit.referrer.slice(0, 30)}${visit.referrer.length > 30 ? '...' : ''}</span>
            </div>
        `).join('');
    }

    setupCharts() {
        this.viewsChart = new Chart(document.getElementById('viewsChart'), {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Page Views',
                    data: [],
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { beginAtZero: true }
                }
            }
        });

        this.referrersChart = new Chart(document.getElementById('referrersChart'), {
            type: 'doughnut',
            data: {
                labels: [],
                datasets: [{
                    data: [],
                    backgroundColor: ['#667eea', '#764ba2', '#f093fb', '#f5576c', '#4facfe']
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        });
    }

    updateCharts() {
        // Update views chart (last 20 visits)
        const recentTimestamps = this.data.timestamps.slice(-20);
        const labels = recentTimestamps.map(ts => new Date(ts).toLocaleTimeString());
        const dataPoints = Array(recentTimestamps.length).fill(1);

        this.viewsChart.data.labels = labels;
        this.viewsChart.data.datasets[0].data = dataPoints;
        this.viewsChart.update('none');

        // Update referrers chart
        const referrers = Object.entries(this.data.referrers)
            .sort(([,a], [,b]) => b - a)
            .slice(0, 5);
        
        this.referrersChart.data.labels = referrers.map(([ref]) => ref.slice(0, 15) + (ref.length > 15 ? '...' : ''));
        this.referrersChart.data.datasets[0].data = referrers.map(([, count]) => count);
        this.referrersChart.update('none');
    }

    exportData() {
        const dataStr = JSON.stringify(this.data, null, 2);
        const dataBlob = new Blob([dataStr], {type: 'application/json'});
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `analytics_${new Date().toISOString().slice(0,10)}.json`;
        link.click();
    }

    clearData() {
        if (confirm('Clear all analytics data?')) {
            localStorage.removeItem(this.dataKey);
            localStorage.removeItem('visitor_id');
            location.reload();
        }
    }
}

// Initialize tracker when page loads
document.addEventListener('DOMContentLoaded', () => {
    new AnalyticsTracker();
});