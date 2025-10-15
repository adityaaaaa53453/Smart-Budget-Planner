const expenseCategories = [
    'Food & Dining',
    'Transportation',
    'Shopping',
    'Entertainment',
    'Bills & Utilities',
    'Healthcare',
    'Education',
    'Other Expenses'
];

const incomeCategories = [
    'Salary',
    'Freelance',
    'Investment',
    'Gift',
    'Other Income'
];

let currentTab = 'expense';
let transactions = [];

function init() {
    setDefaultDate();
    updateCategoryDropdown();
    loadFromStorage();
    updateStats();
    renderTransactions();
}


function setDefaultDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('date').value = today;
}


function switchTab(tab) {
    currentTab = tab;
    document.querySelectorAll('.tab-button').forEach(t => t.classList.remove('active'));
    event.target.classList.add('active');
    
    document.getElementById('btnText').textContent = 
        tab === 'expense' ? '➕ Add Expense' : '➕ Add Income';
    updateCategoryDropdown();
    document.getElementById('amount').value = '';
    document.getElementById('description').value = '';
}


function updateCategoryDropdown() {
    const select = document.getElementById('category');
    const categories = currentTab === 'expense' ? expenseCategories : incomeCategories;
    select.innerHTML = '<option value="">Select category</option>';
    
    categories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        select.appendChild(option);
    });
}


function addTransaction(e) {
    e.preventDefault();
    
    const amount = parseFloat(document.getElementById('amount').value);
    const category = document.getElementById('category').value;
    const description = document.getElementById('description').value;
    const date = document.getElementById('date').value;

    if (!amount || !category || !date) {
        alert('Please fill in all required fields');
        return;
    }

    const transaction = {
        id: Date.now(),
        type: currentTab,
        amount,
        category,
        description,
        date
    };

    transactions.push(transaction);
    saveToStorage();
    updateStats();
    renderTransactions();
    
    document.getElementById('transactionForm').reset();
    setDefaultDate();
}

function deleteTransaction(id) {
    transactions = transactions.filter(t => t.id !== id);
    saveToStorage();
    updateStats();
    renderTransactions();
}

function updateStats() {
    const income = transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const expense = transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const balance = income - expense;

    document.getElementById('totalIncome').textContent = `$${income.toFixed(2)}`;
    document.getElementById('totalExpense').textContent = `$${expense.toFixed(2)}`;
    document.getElementById('netBalance').textContent = `$${balance.toFixed(2)}`;

    updateCategoryBreakdown();
}

function updateCategoryBreakdown() {
    const categories = {};
    
    transactions
        .filter(t => t.type === 'expense')
        .forEach(t => {
            if (!categories[t.category]) {
                categories[t.category] = 0;
            }
            categories[t.category] += t.amount;
        });

    const container = document.getElementById('categoryBreakdown');
    
    if (Object.keys(categories).length === 0) {
        container.innerHTML = '<div class="no-data">No expense data available</div>';
        return;
    }

    container.innerHTML = Object.entries(categories)
        .map(([category, amount]) => `
            <div class="category-item">
                <div class="category-name">${category}</div>
                <div class="category-amount">$${amount.toFixed(2)}</div>
            </div>
        `).join('');
}

function renderTransactions() {
    const container = document.getElementById('transactionList');
    
    if (transactions.length === 0) {
        container.innerHTML = 
            '<div class="empty-state">No transactions yet. Add your first transaction!</div>';
        return;
    }

    const sorted = [...transactions].sort((a, b) => 
        new Date(b.date) - new Date(a.date)
    );
    
    container.innerHTML = sorted
        .map(t => `
            <div class="transaction-item ${t.type}">
                <div class="transaction-info">
                    <div class="transaction-category">${t.category}</div>
                    <div class="transaction-desc">${t.description || 'No description'}</div>
                </div>
                <div class="transaction-date">
                    ${new Date(t.date).toLocaleDateString()}
                </div>
                <div class="transaction-amount ${t.type}">
                    ${t.type === 'income' ? '+' : '-'}$${t.amount.toFixed(2)}
                </div>
                <button class="delete-btn" onclick="deleteTransaction(${t.id})">
                    🗑️
                </button>
            </div>
        `).join('');
}


function toggleTheme() {
    document.body.classList.toggle('dark-mode');
    localStorage.setItem(
        'theme',
        document.body.classList.contains('dark-mode') ? 'dark' : 'light'
    );
    updateThemeIcon();
}

function updateThemeIcon() {
    const btn = document.querySelector('.theme-toggle');
    btn.textContent = document.body.classList.contains('dark-mode') ? '☀️' : '🌙';
}

function exportToExcel() {
    if (transactions.length === 0) {
        alert('No transactions to export!');
        return;
    }

    const headers = ['Date', 'Type', 'Category', 'Amount', 'Description'];
  
    const rows = transactions
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .map(t => [
            t.date,
            t.type.toUpperCase(),
            t.category,
            t.amount,
            t.description || '-'
        ]);

    const income = transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const expense = transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const balance = income - expense;

    rows.push([]);
    rows.push(['SUMMARY']);
    rows.push(['Total Income', income]);
    rows.push(['Total Expenses', expense]);
    rows.push(['Net Balance', balance]);

    let csvContent = headers.join(',') + '\n';
    rows.forEach(row => {
        csvContent += row.map(cell => {
 
            if (typeof cell === 'string' && cell.includes(',')) {
                return `"${cell}"`;
            }
            return cell;
        }).join(',') + '\n';
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `transactions_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// Save transactions to localStorage
function saveToStorage() {
    localStorage.setItem('transactions', JSON.stringify(transactions));
}


function loadFromStorage() {
    const stored = localStorage.getItem('transactions');
    if (stored) {
        transactions = JSON.parse(stored);
    }

    const theme = localStorage.getItem('theme');
    if (theme === 'dark') {
        document.body.classList.add('dark-mode');
    }
    updateThemeIcon();
}


init();