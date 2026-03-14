class PocketTrack {
    constructor() {
        this.expenses = JSON.parse(localStorage.getItem('pockettrack-expenses')) || [];
        this.currentFilter = { category: '', date: '' };
        this.chart = null;
        
        this.init();
    }

    init() {
        this.setDefaultDate();
        this.bindEvents();
        this.render();
        this.updateSummary();
        this.renderChart();
    }

    setDefaultDate() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('expenseDate').value = today;
    }

    bindEvents() {
        // Form submission
        document.getElementById('expenseForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addExpense();
        });

        // Filters
        document.getElementById('categoryFilter').addEventListener('change', (e) => {
            this.currentFilter.category = e.target.value;
            this.render();
        });

        document.getElementById('dateFilter').addEventListener('change', (e) => {
            this.currentFilter.date = e.target.value;
            this.render();
        });

        // Intersection Observer for chart animation
        const chartSection = document.querySelector('.chart-section');
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    this.renderChart();
                    observer.unobserve(chartSection);
                }
            });
        });
        observer.observe(chartSection);
    }

    addExpense() {
        const name = document.getElementById('expenseName').value;
        const amount = parseFloat(document.getElementById('expenseAmount').value);
        const category = document.getElementById('expenseCategory').value;
        const date = document.getElementById('expenseDate').value;

        const expense = {
            id: Date.now().toString(),
            name,
            amount,
            category,
            date,
            timestamp: new Date().getTime()
        };

        this.expenses.unshift(expense);
        this.saveToStorage();
        this.render();
        this.updateSummary();
        this.renderChart();

        // Reset form
        document.getElementById('expenseForm').reset();
        this.setDefaultDate();
    }

    deleteExpense(id) {
        this.expenses = this.expenses.filter(expense => expense.id !== id);
        this.saveToStorage();
        this.render();
        this.updateSummary();
        this.renderChart();
    }

    getFilteredExpenses() {
        let filtered = [...this.expenses];

        if (this.currentFilter.category) {
            filtered = filtered.filter(expense => expense.category === this.currentFilter.category);
        }

        if (this.currentFilter.date) {
            filtered = filtered.filter(expense => expense.date === this.currentFilter.date);
        }

        return filtered;
    }

    updateSummary() {
        const filteredExpenses = this.getFilteredExpenses();
        
        const today = new Date().toISOString().split('T')[0];
        const thisMonth = new Date().getFullYear() + '-' + 
                         String(new Date().getMonth() + 1).padStart(2, '0');

        const todaySpending = filteredExpenses
            .filter(expense => expense.date === today)
            .reduce((sum, expense) => sum + expense.amount, 0);

        const monthlySpending = filteredExpenses
            .filter(expense => expense.date.startsWith(thisMonth))
            .reduce((sum, expense) => sum + expense.amount, 0);

        const totalSpending = filteredExpenses
            .reduce((sum, expense) => sum + expense.amount, 0);

        document.getElementById('todayAmount').textContent = `₹${todaySpending.toLocaleString('en-IN', {maximumFractionDigits: 0})}`;
        document.getElementById('monthAmount').textContent = `₹${monthlySpending.toLocaleString('en-IN', {maximumFractionDigits: 0})}`;
        document.getElementById('totalAmount').textContent = `₹${totalSpending.toLocaleString('en-IN', {maximumFractionDigits: 0})}`;
    }

    render() {
        const filteredExpenses = this.getFilteredExpenses();
        const expensesList = document.getElementById('expensesList');
        
        if (filteredExpenses.length === 0) {
            expensesList.innerHTML = '<p style="text-align: center; color: #6b5e4f; padding: 40px;">No expenses found. Add your first expense above! 🎉</p>';
            return;
        }

        expensesList.innerHTML = filteredExpenses.slice(0, 10).map(expense => {
            const categoryIcons = {
                'Food': '🍔',
                'Transport': '🚗',
                'Shopping': '🛍️',
                'Bills': '💡',
                'Entertainment': '🎮',
                'Other': '📦'
            };

            return `
                <div class="expense-card">
                    <div class="expense-icon">${categoryIcons[expense.category]}</div>
                    <div class="expense-details">
                        <h4>${expense.name}</h4>
                        <div class="expense-meta">${expense.category} • ${new Date(expense.date).toLocaleDateString('en-IN')}</div>
                    </div>
                    <div>
                        <div class="expense-amount">₹${expense.amount.toLocaleString('en-IN', {maximumFractionDigits: 0})}</div>
                        <button class="delete-btn" onclick="pocketTrack.deleteExpense('${expense.id}')">×</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    getCategoryData() {
        const filteredExpenses = this.getFilteredExpenses();
        const categoryTotals = {};

        filteredExpenses.forEach(expense => {
            categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + expense.amount;
        });

        return Object.entries(categoryTotals).map(([category, amount]) => ({
            category,
            amount
        })).sort((a, b) => b.amount - a.amount);
    }

    renderChart() {
        const ctx = document.getElementById('categoryChart').getContext('2d');
        const categoryData = this.getCategoryData();

        if (this.chart) {
            this.chart.destroy();
        }

        this.chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: categoryData.map(item => item.category),
               datasets: [{
                    label: 'Spending',
                    data: categoryData.map(item => item.amount),
                    maxBarThickness: 60,
                    barPercentage: 0.5,
                    categoryPercentage: 0.5,
                    backgroundColor: [
                        'rgba(139, 111, 71, 0.8)',
                        'rgba(166, 138, 100, 0.8)',
                        'rgba(210, 190, 150, 0.8)',
                        'rgba(184, 160, 120, 0.8)',
                        'rgba(240, 230, 200, 0.8)',
                        'rgba(200, 180, 140, 0.8)'
                    ],
                    borderColor: [
                        'rgba(139, 111, 71, 1)',
                        'rgba(166, 138, 100, 1)',
                        'rgba(210, 190, 150, 1)',
                        'rgba(184, 160, 120, 1)',
                        'rgba(240, 230, 200, 1)',
                        'rgba(200, 180, 140, 1)'
                    ],
                    borderWidth: 2,
                    borderRadius: 9,
                    borderSkipped: false,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(139, 111, 71, 0.1)'
                        },
                        ticks: {
                            color: '#6b5e4f'
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            color: '#6b5e4f'
                        }
                    }
                },
                animation: {
                    duration: 1000,
                    easing: 'easeOutQuart'
                }
            }
        });
    }

    saveToStorage() {
        localStorage.setItem('pockettrack-expenses', JSON.stringify(this.expenses));
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.pocketTrack = new PocketTrack();
});
