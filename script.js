/**
 * جملة بركات المرتضى - النظام الإداري
 */

const generateId = () => Date.now().toString(36) + Math.random().toString(36).substr(2);
const el = id => document.getElementById(id);

// Storage
let db = JSON.parse(localStorage.getItem('brkt_db')) || {
    items: [],
    customers: [],
    transactions: [], // {id, type(pay,sale-cash,sale-debt), date, custId, amnt, items, details}
};
function saveDB() {
    localStorage.setItem('brkt_db', JSON.stringify(db));
}

// Global UI State
const appState = {
    currentCustomer: null,
    saleItems: [], // array of {id, name, buy, sell, qty} for current sale
    saleType: null, // 'cash', 'debt', 'direct'
    receiptData: null
};

// ========================
// 1. App Core / Login
// ========================
function appLogin() {
    const pass = el('login-pass').value;
    if(pass === '1001') {
        el('login-screen').classList.remove('active');
        el('login-screen').classList.add('hidden');
        el('welcome-screen').classList.remove('hidden');
        el('welcome-screen').classList.add('active');
        
        setTimeout(() => {
            el('welcome-screen').classList.remove('active');
            el('welcome-screen').classList.add('hidden');
            el('app-screen').classList.remove('hidden');
            el('app-screen').classList.add('active');
            app.renderItems();
        }, 4000);
    } else {
        el('login-error').classList.remove('hidden');
    }
}

const app = {
    // Nav
    switchTab(tabId, navBtn) {
        document.querySelectorAll('.tab-content').forEach(c => {
            c.classList.remove('active');
            c.classList.add('hidden');
        });
        document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
        
        el(`tab-${tabId}`).classList.remove('hidden');
        el(`tab-${tabId}`).classList.add('active');
        navBtn.classList.add('active');

        if(tabId === 'inventory') this.renderItems();
        if(tabId === 'customers') { this.closeCustomerView(); this.renderCustomers(); }
        if(tabId === 'profits') this.renderProfits();
    },

    closeModal(modalId) {
        el(modalId).classList.add('hidden');
    },

    // ========================
    // 2. Inventory
    // ========================
    addItem() {
        const name = el('inv-name').value;
        const buy = parseFloat(el('inv-buy').value);
        const sell = parseFloat(el('inv-sell').value);
        const qty = parseInt(el('inv-qty').value);

        if(!name || isNaN(buy) || isNaN(sell) || isNaN(qty)) return alert("يرجى ملء جميع الحقول بشكل صحيح");
        
        db.items.push({ id: generateId(), name, buy, sell, qty });
        saveDB();
        
        el('inv-name').value = ''; el('inv-buy').value = ''; el('inv-sell').value = ''; el('inv-qty').value = '';
        this.renderItems();
    },

    renderItems() {
        const search = el('inv-search').value.toLowerCase();
        const list = el('inventory-list');
        list.innerHTML = '';
        const filtered = db.items.filter(i => i.name.toLowerCase().startsWith(search));
        
        filtered.forEach(item => {
            list.innerHTML += `
                <div class="list-item">
                    <div>
                        <div class="font-bold text-white mb-1">${item.name}</div>
                        <div class="text-sm text-gray">سعر: <span class="text-[#10b981]">${item.sell}</span> | المتوفر: ${item.qty}</div>
                    </div>
                    <div class="flex gap-2">
                        <button class="action-icon edit" onclick="app.openEditItem('${item.id}')">✎</button>
                        <button class="action-icon delete" onclick="app.deleteItem('${item.id}')">🗑</button>
                    </div>
                </div>
            `;
        });
    },

    deleteItem(id) {
        if(confirm("هل أنت متأكد من الحذف؟")) {
            db.items = db.items.filter(i => i.id !== id);
            saveDB(); this.renderItems();
        }
    },

    // Edit Item
    currentEditItemId: null,
    openEditItem(id) {
        const item = db.items.find(i => i.id === id);
        if(!item) return;
        this.currentEditItemId = id;
        el('edit-inv-name').value = item.name;
        el('edit-inv-buy').value = item.buy;
        el('edit-inv-sell').value = item.sell;
        el('edit-inv-qty').value = item.qty;
        el('modal-edit-item').classList.remove('hidden');
    },
    saveEditItem() {
        const item = db.items.find(i => i.id === this.currentEditItemId);
        if(!item) return;
        item.name = el('edit-inv-name').value;
        item.buy = parseFloat(el('edit-inv-buy').value);
        item.sell = parseFloat(el('edit-inv-sell').value);
        item.qty = parseInt(el('edit-inv-qty').value);
        saveDB();
        this.closeModal('modal-edit-item');
        this.renderItems();
    },

    // ========================
    // 3. Customers
    // ========================
    formatPhone(input) {
        // Convert arabic numerals to english
        let val = input.value.replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[^0-9]/g, '');
        if(val.length > 0 && val[0] !== '7') val = '7' + val.substring(0);
        input.value = val;
    },

    addCustomer() {
        const name = el('cust-name').value;
        let phone = el('cust-phone').value;
        const details = el('cust-details').value;

        if(!name || !phone) return alert("الاسم ورقم الهاتف مطلوبان");
        
        db.customers.push({ id: generateId(), name, phone, details, balance: 0.0 });
        saveDB();
        
        el('cust-name').value = ''; el('cust-phone').value = '7'; el('cust-details').value = '';
        this.renderCustomers();
    },

    renderCustomers() {
        const search = el('cust-search').value.toLowerCase();
        const list = el('customers-list');
        list.innerHTML = '';
        const filtered = db.customers.filter(c => c.name.toLowerCase().startsWith(search));
        
        filtered.forEach(cust => {
            const debtStr = cust.balance < 0 ? `<span class="danger-text font-bold">مطلوب: ${Math.abs(cust.balance)}</span>` : 
                            (cust.balance > 0 ? `<span class="success-text">يطلبنا: ${cust.balance}</span>` : 'لا يوجد دين');
            list.innerHTML += `
                <div class="list-item" onclick="app.openCustomerView('${cust.id}')">
                    <div>
                        <div class="font-bold text-white mb-1">${cust.name}</div>
                        <div class="text-sm">${debtStr}</div>
                    </div>
                </div>
            `;
        });
    },

    openCustomerView(id) {
        appState.currentCustomer = db.customers.find(c => c.id === id);
        el('customers-main-view').classList.add('hidden');
        el('customer-details-view').classList.remove('hidden');
        this.refreshCustomerView();
    },

    refreshCustomerView() {
        const c = appState.currentCustomer;
        el('cd-name').innerText = c.name;
        el('cd-debt').innerText = Math.abs(c.balance);
        el('cd-debt').className = c.balance < 0 ? 'danger-text font-bold' : (c.balance > 0 ? 'success-text font-bold' : '');
        this.renderCustomerTransactions();
    },

    closeCustomerView() {
        appState.currentCustomer = null;
        el('customer-details-view').classList.add('hidden');
        el('customers-main-view').classList.remove('hidden');
        this.renderCustomers();
    },

    renderCustomerTransactions() {
        const list = el('customer-transactions');
        list.innerHTML = '';
        const txs = db.transactions.filter(t => t.custId === appState.currentCustomer?.id).reverse();
        txs.forEach(t => {
            const d = new Date(t.date).toLocaleDateString('ar-IQ', {year: 'numeric', month:'short', day:'numeric'});
            let typeStr = t.type === 'pay' ? 'تسديد' : (t.type === 'sale-cash' ? 'بيع حاضر' : 'دين جديد');
            let color = t.type === 'pay' ? 'success-text' : (t.type === 'sale-cash' ? 'text-[#0ea5e9]' : 'danger-text');
            list.innerHTML += `
                <div class="list-item" style="cursor:default">
                    <div>
                        <div class="font-bold ${color}">${typeStr}: ${t.amnt}</div>
                        <div class="text-sm text-gray">${d}</div>
                    </div>
                    <div class="action-icon info text-sm" onclick="app.reprintTx('${t.id}')">🖨️</div>
                </div>
            `;
        });
    },

    // ========================
    // 4. Customer Payments
    // ========================
    openPayFlow() {
        if(!appState.currentCustomer) return;
        el('pay-rem-debt').innerText = Math.abs(appState.currentCustomer.balance);
        el('pay-amount').value = ''; el('pay-notes').value = '';
        el('modal-pay').classList.remove('hidden');
    },

    processPayment() {
        const c = appState.currentCustomer;
        const amnt = parseFloat(el('pay-amount').value);
        if(isNaN(amnt) || amnt <= 0) return;
        
        c.balance += amnt; // paying debt adds to balance
        const tx = { id: generateId(), type: 'pay', date: new Date().toISOString(), custId: c.id, amnt: amnt, details: el('pay-notes').value };
        db.transactions.push(tx);
        saveDB();
        
        this.closeModal('modal-pay');
        this.refreshCustomerView();
        this.renderCustomers();
        
        // Receipt Generation
        appState.receiptData = {
            title: 'وصل تسديد',
            customerName: c.name,
            totalText: 'المبلغ المسدد',
            totalAmnt: amnt,
            remDebt: Math.abs(c.balance),
            date: new Date().toLocaleDateString('ar-IQ'),
            items: null
        };
        el('modal-receipt').classList.remove('hidden');
    },

    // ========================
    // 5. Sales (Cash / Debt / Direct)
    // ========================
    startDirectSale() {
        const name = el('ds-buyer-name').value || 'زبون عام';
        appState.currentCustomer = { id: null, name, balance: 0 }; // Fake object for direct sale
        this.openSaleFlow('direct');
    },

    openSaleFlow(type) { // 'cash', 'debt', 'direct'
        appState.saleType = type;
        appState.saleItems = [];
        el('sale-items-container').innerHTML = '';
        el('sale-total').innerText = '0';
        
        let title = "بيع مباشر - حاضر";
        if(type === 'cash') title = "بيع لزبون - حاضر (لا يسجل كدين)";
        if(type === 'debt') title = "تسجيل قامة دين جديد";
        
        el('sale-modal-title').innerText = title;
        
        if(type === 'debt') {
            el('sale-debt-options').classList.remove('hidden');
            el('sale-paid-amount').value = '';
            el('sale-debt-rem').innerText = '0';
        } else {
            el('sale-debt-options').classList.add('hidden');
        }
        
        this.addSaleRow();
        el('modal-sale').classList.remove('hidden');
    },

    addSaleRow() {
        const rowId = generateId();
        const html = `
            <div class="sale-item-row" id="srow-${rowId}" data-has-selected="false">
                <button class="remove-row-btn" onclick="app.removeSaleRow('${rowId}')">×</button>
                <div class="input-container mb-1">
                    <input type="text" class="search-input" onkeyup="app.filterSaleSearch(this, '${rowId}')" required placeholder=" ">
                    <label>ابحث عن المادة</label>
                </div>
                <div class="search-dropdown" id="sdd-${rowId}"></div>
                <div class="item-details hidden mt-3" id="sdt-${rowId}">
                    <p class="text-sm text-[#10b981] font-bold">السعر: <span class="lbl-price">0</span> | المتوفر: <span class="lbl-stock">0</span></p>
                    <div class="flex items-center gap-2 mt-2">
                        <button class="qty-ctrl-btn" onclick="app.modQty('${rowId}', 1)">+</button>
                        <input type="number" class="lbl-qty text-center w-16 bg-[#00000040] border border-[rgba(255,255,255,0.1)] rounded text-white py-1" value="1" disabled>
                        <button class="qty-ctrl-btn" onclick="app.modQty('${rowId}', -1)">-</button>
                    </div>
                </div>
            </div>
        `;
        el('sale-items-container').insertAdjacentHTML('beforeend', html);
    },

    removeSaleRow(rowId) {
        appState.saleItems = appState.saleItems.filter(i => i.rowId !== rowId);
        el(`srow-${rowId}`).remove();
        this.calcSaleTotal();
    },

    filterSaleSearch(inputNode, rowId) {
        const v = inputNode.value.toLowerCase();
        const dd = el(`sdd-${rowId}`);
        if(!v) { dd.style.display = 'none'; return; }
        
        const res = db.items.filter(i => i.name.toLowerCase().startsWith(v) && i.qty > 0);
        dd.innerHTML = '';
        if(res.length === 0) {
            dd.innerHTML = '<div class="dropdown-item text-gray">لا يوجد نتائج</div>';
        } else {
            res.forEach(item => {
                dd.innerHTML += `<div class="dropdown-item" onclick="app.selectSaleItem('${rowId}', '${item.id}')">${item.name} | ${item.sell} د.ع</div>`;
            });
        }
        dd.style.display = 'block';
    },

    selectSaleItem(rowId, itemId) {
        const item = db.items.find(i => i.id === itemId);
        el(`sdd-${rowId}`).style.display = 'none';
        
        const rowWrap = el(`srow-${rowId}`);
        rowWrap.querySelector('.search-input').value = item.name;
        rowWrap.querySelector('.search-input').disabled = true;
        
        const dtWrap = el(`sdt-${rowId}`);
        dtWrap.classList.remove('hidden');
        dtWrap.querySelector('.lbl-price').innerText = item.sell;
        dtWrap.querySelector('.lbl-stock').innerText = item.qty;
        dtWrap.querySelector('.lbl-qty').value = 1;
        
        // Save to state
        appState.saleItems = appState.saleItems.filter(i => i.rowId !== rowId); // remove old if changed
        appState.saleItems.push({ rowId, id: item.id, name: item.name, buy: item.buy, sell: item.sell, qty: 1, maxQty: item.qty });
        
        this.calcSaleTotal();
    },

    modQty(rowId, delta) {
        const o = appState.saleItems.find(i => i.rowId === rowId);
        if(!o) return;
        let nq = o.qty + delta;
        if(nq < 1) nq = 1;
        if(nq > o.maxQty) nq = o.maxQty;
        o.qty = nq;
        
        el(`srow-${rowId}`).querySelector('.lbl-qty').value = nq;
        this.calcSaleTotal();
    },

    calcSaleTotal() {
        const tot = appState.saleItems.reduce((acc, curr) => acc + (curr.sell * curr.qty), 0);
        el('sale-total').innerText = tot;
        this.calcSaleDebtRemaining();
    },

    calcSaleDebtRemaining() {
        if(appState.saleType !== 'debt') return;
        const tot = appState.saleItems.reduce((acc, curr) => acc + (curr.sell * curr.qty), 0);
        const paid = parseFloat(el('sale-paid-amount').value) || 0;
        let rem = tot - paid;
        el('sale-debt-rem').innerText = rem > 0 ? rem : 0;
    },

    processSale() {
        if(appState.saleItems.length === 0) return alert("لا توجد مواد مضافة للبيع!");
        const tot = appState.saleItems.reduce((acc, curr) => acc + (curr.sell * curr.qty), 0);
        
        let txAmnt = tot;
        let finalDebtAdd = 0;
        let paidPart = 0;

        if(appState.saleType === 'debt') {
            paidPart = parseFloat(el('sale-paid-amount').value) || 0;
            finalDebtAdd = tot - paidPart;
            if(finalDebtAdd < 0) finalDebtAdd = 0;
        }

        // Deduct inventory
        appState.saleItems.forEach(si => {
            const dbItem = db.items.find(i => i.id === si.id);
            if(dbItem) dbItem.qty -= si.qty;
        });

        // Handle Customer Debt
        let cId = null;
        let remBalance = 0;
        if(appState.saleType !== 'direct' && appState.currentCustomer.id) {
            cId = appState.currentCustomer.id;
            const c = db.customers.find(x => x.id === cId);
            if(appState.saleType === 'debt') {
                c.balance -= finalDebtAdd; // Subtract because negative is debt
            }
            remBalance = Math.abs(c.balance);
        }

        const tx = {
            id: generateId(),
            type: appState.saleType === 'debt' ? 'sale-debt' : 'sale-cash',
            date: new Date().toISOString(),
            custId: cId,
            buyerName: appState.currentCustomer.name, // Will hold direct buyer name or customer name
            amnt: appState.saleType === 'debt' ? finalDebtAdd : tot,
            totBeforePaid: tot,
            paidPart: paidPart,
            items: appState.saleItems.map(si => ({id: si.id, name: si.name, buy: si.buy, sell: si.sell, qty: si.qty}))
        };
        db.transactions.push(tx);
        saveDB();

        this.closeModal('modal-sale');
        if(cId) this.refreshCustomerView();
        this.renderItems();

        // Print/Whatsapp Data
        let receiptTitle = "بيع مباشر (حاضر)";
        if(appState.saleType === 'debt') receiptTitle = "قائمة دين";
        if(appState.saleType === 'cash') receiptTitle = "بيع لزبون (حاضر)";

        appState.receiptData = {
            title: receiptTitle,
            customerName: appState.currentCustomer.name,
            totalText: 'المبلغ الكلي',
            totalAmnt: tot,
            paidPart: appState.saleType === 'debt' ? paidPart : tot,
            remDebt: cId ? remBalance : 0,
            date: new Date().toLocaleDateString('ar-IQ'),
            items: tx.items
        };
        el('modal-receipt').classList.remove('hidden');
    },

    // ========================
    // 6. Prints and Whatsapp
    // ========================
    buildReceiptHtml(rData) {
        let h = `<div class="receipt-container">
            <h1>جملة بركات المرتضى</h1>
            <h2>${rData.title}</h2>
            <p>التاريخ: ${rData.date}</p>
            <p>الاسم: ${rData.customerName}</p>
        `;
        if(rData.items) {
             h += `<table class="receipt-table"><tr><th>المادة</th><th>الكمية</th><th>السعر</th><th>المجموع</th></tr>`;
             rData.items.forEach(i => {
                h += `<tr><td>${i.name}</td><td>${i.qty}</td><td>${i.sell}</td><td>${i.qty*i.sell}</td></tr>`;
             });
             h += `</table>`;
        }
        h += `<div class="receipt-total">${rData.totalText}: ${rData.totalAmnt}</div>`;
        
        if(rData.paidPart !== undefined && rData.paidPart !== rData.totalAmnt) {
            h += `<div>المدفوع من القائمة: ${rData.paidPart}</div>`;
            h += `<div>متبقي القائمة: ${rData.totalAmnt - rData.paidPart}</div>`;
        }
        if(rData.remDebt > 0) {
            h += `<div class="receipt-total">الديون الكلية الباقية المطلوبة: ${rData.remDebt}</div>`;
        }
        h += `</div>`;
        return h;
    },

    buildWhatsappText(rData) {
        let txt = `جملة بركات المرتضى\n`;
        txt += `النوع: *${rData.title}*\n`;
        txt += `التاريخ: ${rData.date}\n`;
        txt += `السيد/ة: ${rData.customerName}\n\n`;
        
        if(rData.items && rData.items.length > 0) {
            txt += `تفاصيل العملية:\n`;
            rData.items.forEach(i => {
                txt += `- ${i.name} : ${i.qty} × ${i.sell} = ${i.qty*i.sell}\n`;
            });
            txt += `\n`;
        }
        
        txt += `المبلغ الكلي للقائمة: ${rData.totalAmnt}\n`;
        if(rData.paidPart !== undefined && rData.paidPart !== rData.totalAmnt) {
            txt += `المدفوع: ${rData.paidPart}\n`;
            txt += `المتبقي من القائمة إضافة للدين: ${rData.totalAmnt - rData.paidPart}\n`;
        }
        if(rData.remDebt > 0) {
            txt += `\n*الديون الكلية الباقية بذمتكم: ${rData.remDebt}*\n`;
        }
        return encodeURIComponent(txt);
    },

    printCurrentReceipt() {
        const rData = appState.receiptData;
        if(!rData) return;
        el('print-area').innerHTML = this.buildReceiptHtml(rData);
        window.print();
    },

    shareWhatsappCurrent() {
        const rData = appState.receiptData;
        if(!rData) return;
        const txt = this.buildWhatsappText(rData);
        let phone = '';
        if(appState.currentCustomer && appState.currentCustomer.phone) {
             phone = appState.currentCustomer.phone;
        }
        const url = `https://wa.me/${phone}?text=${txt}`;
        window.open(url, '_blank');
    },

    reprintTx(txId) {
        const tx = db.transactions.find(t => t.id === txId);
        if(!tx) return;
        const c = db.customers.find(cx => cx.id === tx.custId) || {name: 'غير معروف', balance: 0};
        
        let title = tx.type === 'pay' ? 'وصل تسديد سابقة' : (tx.type === 'sale-cash' ? 'قائمة بيع حاضر سابقة' : 'قائمة دين سابقة');
        appState.receiptData = {
            title: title,
            customerName: c.name,
            totalText: tx.type === 'pay' ? 'المبلغ المسدد' : 'المبلغ الكلي للقائمة',
            totalAmnt: tx.totBeforePaid || tx.amnt,
            paidPart: tx.paidPart,
            remDebt: Math.abs(c.balance),
            date: new Date(tx.date).toLocaleDateString('ar-IQ'),
            items: tx.items
        };
        el('modal-receipt').classList.remove('hidden');
    },

    // ========================
    // 7. Profits
    // ========================
    renderProfits() {
        const now = new Date();
        const thirtyDaysAgo = new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000));
        
        let totalProfit = 0;
        const itemProfits = {}; // { itemId: {name, qtySold, totalProfit, totalRev, totalBuy} }

        db.transactions.forEach(tx => {
            const tDate = new Date(tx.date);
            if(tDate >= thirtyDaysAgo && tx.items) {
                tx.items.forEach(it => {
                    const profitPerItem = it.sell - it.buy;
                    const rowProfit = profitPerItem * it.qty;
                    totalProfit += rowProfit;

                    if(!itemProfits[it.id]) {
                        itemProfits[it.id] = { name: it.name, qtySold: 0, profit: 0, buyCost: it.buy, sellPrice: it.sell };
                    }
                    itemProfits[it.id].qtySold += it.qty;
                    itemProfits[it.id].profit += rowProfit;
                });
            }
        });

        el('total-profit-val').innerText = totalProfit;
        
        const list = el('profits-list');
        list.innerHTML = '';
        Object.values(itemProfits).forEach(p => {
            list.innerHTML += `
                <div class="list-item" style="cursor:default">
                    <div>
                        <div class="font-bold text-white mb-1">${p.name}</div>
                        <div class="text-sm text-gray">الكمية المباعة: ${p.qtySold} | الشراء: ${p.buyCost} | البيع: ${p.sellPrice}</div>
                    </div>
                    <div>
                        <div class="font-bold text-[#10b981]">ربح: ${p.profit}</div>
                    </div>
                </div>
            `;
        });
    }

};
