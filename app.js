/**
 * ==============================================================================
 * NAMA TOKO ANDA - INVOICE & REKAP SPREADSHEET APPLICATION
 * Core Application Logic & State Management
 * ==============================================================================
 */

// State Default Toko & Bisnis
const DEFAULT_BUSINESS = {
  name: "NAMA TOKO ANDA",
  address: "Jl. Contoh No. 123, Kota Anda",
  wa: "0800 0000 0000",
  ig: "akun.toko"
};

// URL Google Spreadsheet Web App Default Permanen
const DEFAULT_SPREADSHEET_URL = ""; // dikosongkan: isi lewat menu Google Sheets di aplikasi

// State Aplikasi
let state = {
  business: { ...DEFAULT_BUSINESS },
  invoice: {
    invoiceNumber: "20260010",
    invoiceDate: formatDateIndo(new Date()),
    customerName: "",
    customerAddress: "Di Tempat",
    items: [
      {
        id: generateId(),
        description: "Produk A",
        quantity: 2,
        unitPrice: 100000,
        amount: 200000
      },
      {
        id: generateId(),
        description: "Ongkos Kirim",
        quantity: 1,
        unitPrice: 50000,
        amount: 50000
      }
    ],
    notes: "Lunas"
  },
  settings: {
    spreadsheetUrl: DEFAULT_SPREADSHEET_URL,
    autoSyncOnPrint: true
  },
  history: [],
  isSyncing: false
};

// Inisialisasi saat Halaman Dimuat
document.addEventListener("DOMContentLoaded", () => {
  loadFromLocalStorage();
  initEventListeners();
  
  // Otomatis tentukan Nomor Invoice berikutnya berdasarkan riwayat yang tersimpan
  if (state.history.length > 0) {
    state.invoice.invoiceNumber = getNextInvoiceNumber();
  }
  
  renderForm();
  renderPreview();
  renderHistoryTable();
  updateSyncStatusIndicator();
});

// ==============================================================================
// LOCAL STORAGE MANAGEMENT
// ==============================================================================

function loadFromLocalStorage() {
  try {
    state.business = { ...DEFAULT_BUSINESS };

    const savedSettings = localStorage.getItem("invoiceapp_settings");
    if (savedSettings) {
      state.settings = JSON.parse(savedSettings);
      if (!state.settings.spreadsheetUrl) {
        state.settings.spreadsheetUrl = DEFAULT_SPREADSHEET_URL;
      }
    } else {
      state.settings = {
        spreadsheetUrl: DEFAULT_SPREADSHEET_URL,
        autoSyncOnPrint: true
      };
    }

    const savedHistory = localStorage.getItem("invoiceapp_invoice_history");
    if (savedHistory) state.history = JSON.parse(savedHistory);

    const inputSpreadsheetUrl = document.getElementById("inputSpreadsheetUrl");
    if (inputSpreadsheetUrl) inputSpreadsheetUrl.value = state.settings.spreadsheetUrl || DEFAULT_SPREADSHEET_URL;

    const checkAutoSync = document.getElementById("checkAutoSync");
    if (checkAutoSync) checkAutoSync.checked = state.settings.autoSyncOnPrint !== false;

  } catch (err) {
    console.error("Gagal memuat local storage:", err);
  }
}

function saveToLocalStorage() {
  try {
    localStorage.setItem("invoiceapp_settings", JSON.stringify(state.settings));
    localStorage.setItem("invoiceapp_invoice_history", JSON.stringify(state.history));
  } catch (err) {
    console.error("Gagal menyimpan ke local storage:", err);
  }
}

// ==============================================================================
// AUTO-INCREMENT INVOICE NUMBER ENGINE
// ==============================================================================

function getNextInvoiceNumber() {
  const currentYear = new Date().getFullYear();
  const defaultStartingNumber = `${currentYear}0010`;

  if (!state.history || state.history.length === 0) {
    return defaultStartingNumber;
  }

  let maxNumericValue = 0;
  let sampleFormat = defaultStartingNumber;
  let prefix = "";
  let digitsCount = 8;

  state.history.forEach(item => {
    if (!item.invoiceNumber) return;
    const str = String(item.invoiceNumber).trim();
    
    const match = str.match(/(.*?)(\d+)$/);
    if (match) {
      const currentPrefix = match[1];
      const digitsStr = match[2];
      const numVal = parseInt(digitsStr, 10);
      
      if (numVal > maxNumericValue) {
        maxNumericValue = numVal;
        prefix = currentPrefix;
        digitsCount = digitsStr.length;
        sampleFormat = str;
      }
    }
  });

  if (maxNumericValue > 0) {
    const nextNumVal = maxNumericValue + 1;
    const nextDigitsStr = String(nextNumVal).padStart(digitsCount, "0");
    return `${prefix}${nextDigitsStr}`;
  }

  return defaultStartingNumber;
}

// ==============================================================================
// EVENT LISTENERS & FORM BINDINGS
// ==============================================================================

function initEventListeners() {
  // Input Binding Utama
  bindInput("inputInvoiceNumber", "invoiceNumber");
  bindInput("inputInvoiceDate", "invoiceDate");
  bindInput("inputCustomerName", "customerName");
  bindInput("inputCustomerAddress", "customerAddress");
  bindInput("inputNotes", "notes");

  // Tombol Tambah Item
  const btnAddItem = document.getElementById("btnAddItem");
  if (btnAddItem) {
    btnAddItem.addEventListener("click", () => {
      addItemRow();
    });
  }

  // Tombol Buat Invoice Baru
  const btnNewInvoice = document.getElementById("btnNewInvoice");
  if (btnNewInvoice) {
    btnNewInvoice.addEventListener("click", () => {
      createNewInvoice();
    });
  }

  // Tombol Aksi Terpadu: Cetak & Rekap (Membuka Modal Konfirmasi)
  const btnPrintAndSync = document.getElementById("btnPrintAndSync");
  if (btnPrintAndSync) {
    btnPrintAndSync.addEventListener("click", () => {
      openPrintConfirmation();
    });
  }

  // Tombol Konfirmasi di Modal: Ya, Cetak & Rekap
  const btnConfirmPrintAndSync = document.getElementById("btnConfirmPrintAndSync");
  if (btnConfirmPrintAndSync) {
    btnConfirmPrintAndSync.addEventListener("click", () => {
      executePrintAndSync(true);
    });
  }

  // Tombol Konfirmasi di Modal: Cetak Saja Tanpa Rekap
  const btnConfirmPrintOnly = document.getElementById("btnConfirmPrintOnly");
  if (btnConfirmPrintOnly) {
    btnConfirmPrintOnly.addEventListener("click", () => {
      executePrintAndSync(false);
    });
  }

  // Tombol Simpan Pengaturan Spreadsheet
  const btnSaveSettings = document.getElementById("btnSaveSettings");
  if (btnSaveSettings) {
    btnSaveSettings.addEventListener("click", () => {
      saveSettings();
    });
  }

  // Tombol Test Koneksi Spreadsheet
  const btnTestConnection = document.getElementById("btnTestConnection");
  if (btnTestConnection) {
    btnTestConnection.addEventListener("click", () => {
      testSpreadsheetConnection();
    });
  }

  // Tombol Ekspor Riwayat ke CSV
  const btnExportCSV = document.getElementById("btnExportCSV");
  if (btnExportCSV) {
    btnExportCSV.addEventListener("click", () => {
      exportHistoryToCSV();
    });
  }

  // Quick Suggestion Item Buttons
  document.querySelectorAll(".quick-item-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const name = e.currentTarget.getAttribute("data-name");
      const price = Number(e.currentTarget.getAttribute("data-price")) || 0;
      addItemRow(name, 1, price);
    });
  });
}

function bindInput(elementId, stateProperty) {
  const el = document.getElementById(elementId);
  if (!el) return;

  el.value = state.invoice[stateProperty] || "";
  el.addEventListener("input", (e) => {
    state.invoice[stateProperty] = e.target.value;
    renderPreview();
  });
}

// ==============================================================================
// FORM RENDERING & ITEM ROWS (SMOOTH TYPING - NO FOCUS LOSS)
// ==============================================================================

function renderForm() {
  document.getElementById("inputInvoiceNumber").value = state.invoice.invoiceNumber || "";
  document.getElementById("inputInvoiceDate").value = state.invoice.invoiceDate || "";
  document.getElementById("inputCustomerName").value = state.invoice.customerName || "";
  document.getElementById("inputCustomerAddress").value = state.invoice.customerAddress || "";
  
  const inputNotes = document.getElementById("inputNotes");
  if (inputNotes) inputNotes.value = state.invoice.notes || "";

  renderItemRows();
  updateTotalSummary();
}

function renderItemRows() {
  const container = document.getElementById("itemsContainer");
  if (!container) return;

  container.innerHTML = "";

  state.invoice.items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "flex flex-col sm:flex-row gap-2 items-start sm:items-center bg-gray-50 p-3 rounded-lg border border-gray-200 transition hover:border-gray-300";
    row.setAttribute("data-row-id", item.id);
    row.innerHTML = `
      <div class="flex-1 w-full sm:w-auto">
        <label class="block text-xs font-medium text-gray-500 mb-1 sm:hidden">Deskripsi Barang / Jasa</label>
        <input 
          type="text" 
          placeholder="Nama barang / jasa" 
          class="form-input text-sm item-desc" 
          data-id="${item.id}" 
          value="${escapeHtml(item.description)}"
        />
      </div>
      <div class="w-full sm:w-20">
        <label class="block text-xs font-medium text-gray-500 mb-1 sm:hidden">Qty</label>
        <input 
          type="number" 
          min="0" 
          step="any"
          placeholder="Qty" 
          class="form-input text-sm text-center item-qty" 
          data-id="${item.id}" 
          value="${item.quantity !== undefined ? item.quantity : 1}"
        />
      </div>
      <div class="w-full sm:w-36">
        <label class="block text-xs font-medium text-gray-500 mb-1 sm:hidden">Harga Satuan (Rp)</label>
        <input 
          type="number" 
          min="0" 
          step="any"
          placeholder="Harga Satuan" 
          class="form-input text-sm text-right item-price" 
          data-id="${item.id}" 
          value="${item.unitPrice !== undefined ? item.unitPrice : 0}"
        />
      </div>
      <div class="w-full sm:w-36 flex items-center justify-between sm:justify-end gap-2 pt-1 sm:pt-0">
        <span class="text-xs font-semibold text-gray-500 sm:hidden">Subtotal:</span>
        <span class="text-sm font-bold text-gray-800 item-subtotal-display">${formatRupiah(item.amount)}</span>
        <button 
          type="button" 
          class="text-red-500 hover:text-red-700 hover:bg-red-50 p-1.5 rounded transition btn-delete-item ml-2" 
          data-id="${item.id}" 
          title="Hapus Item"
        >
          <svg class="w-4 h-4 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
          </svg>
        </button>
      </div>
    `;
    container.appendChild(row);
  });

  // Attach dynamic row event listeners
  container.querySelectorAll(".item-desc").forEach(input => {
    input.addEventListener("input", (e) => {
      const id = e.target.getAttribute("data-id");
      const item = state.invoice.items.find(i => i.id === id);
      if (item) {
        item.description = e.target.value;
        renderPreview();
      }
    });
  });

  container.querySelectorAll(".item-qty").forEach(input => {
    input.addEventListener("input", (e) => {
      const id = e.target.getAttribute("data-id");
      const item = state.invoice.items.find(i => i.id === id);
      if (item) {
        const val = e.target.value;
        item.quantity = val === "" ? 0 : parseFloat(val) || 0;
        item.amount = item.quantity * item.unitPrice;
        
        const row = e.target.closest("[data-row-id]");
        if (row) {
          const subtotalEl = row.querySelector(".item-subtotal-display");
          if (subtotalEl) subtotalEl.innerText = formatRupiah(item.amount);
        }

        updateTotalSummary();
        renderPreview();
      }
    });
  });

  container.querySelectorAll(".item-price").forEach(input => {
    input.addEventListener("input", (e) => {
      const id = e.target.getAttribute("data-id");
      const item = state.invoice.items.find(i => i.id === id);
      if (item) {
        const val = e.target.value;
        item.unitPrice = val === "" ? 0 : parseFloat(val) || 0;
        item.amount = item.quantity * item.unitPrice;

        const row = e.target.closest("[data-row-id]");
        if (row) {
          const subtotalEl = row.querySelector(".item-subtotal-display");
          if (subtotalEl) subtotalEl.innerText = formatRupiah(item.amount);
        }

        updateTotalSummary();
        renderPreview();
      }
    });
  });

  container.querySelectorAll(".btn-delete-item").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const id = e.currentTarget.getAttribute("data-id");
      removeItemRow(id);
    });
  });
}

function addItemRow(desc = "", qty = 1, price = 0) {
  state.invoice.items.push({
    id: generateId(),
    description: desc,
    quantity: qty,
    unitPrice: price,
    amount: qty * price
  });
  renderForm();
  renderPreview();
}

function removeItemRow(id) {
  if (state.invoice.items.length <= 1) {
    showToast("Minimal harus ada 1 item di invoice!", "info");
    return;
  }
  state.invoice.items = state.invoice.items.filter(i => i.id !== id);
  renderForm();
  renderPreview();
}

function updateTotalSummary() {
  const total = calculateTotal();
  const totalDisplay = document.getElementById("formTotalDisplay");
  if (totalDisplay) totalDisplay.innerText = formatRupiah(total);
}

function calculateTotal() {
  return state.invoice.items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
}

// ==============================================================================
// PREVIEW RENDERING (PIXEL PERFECT A4)
// ==============================================================================

function renderPreview() {
  // 1. Business Profile Preview
  const previewBusinessName = document.getElementById("previewBusinessName");
  if (previewBusinessName) previewBusinessName.innerText = state.business.name;

  const previewAddress = document.getElementById("previewAddress");
  if (previewAddress) previewAddress.innerText = state.business.address;

  const previewWa = document.getElementById("previewWa");
  if (previewWa) previewWa.innerText = `WA : ${state.business.wa}`;

  const previewIg = document.getElementById("previewIg");
  if (previewIg) {
    const igUsername = state.business.ig || "akun.toko";
    previewIg.innerHTML = `IG : <a href="https://www.instagram.com/${escapeHtml(igUsername)}/" target="_blank" rel="noopener noreferrer">${escapeHtml(igUsername)}</a>`;
  }

  // 2. Invoice Meta Preview
  const previewBillToName = document.getElementById("previewBillToName");
  if (previewBillToName) previewBillToName.innerText = state.invoice.customerName || "-";

  const previewBillToAddress = document.getElementById("previewBillToAddress");
  if (previewBillToAddress) previewBillToAddress.innerText = state.invoice.customerAddress || "";

  const previewInvoiceNumber = document.getElementById("previewInvoiceNumber");
  if (previewInvoiceNumber) previewInvoiceNumber.innerText = state.invoice.invoiceNumber || "-";

  const previewInvoiceDate = document.getElementById("previewInvoiceDate");
  if (previewInvoiceDate) previewInvoiceDate.innerText = state.invoice.invoiceDate || "-";

  // 3. Table Rows Preview
  const tableBody = document.getElementById("previewTableBody");
  if (tableBody) {
    tableBody.innerHTML = "";

    state.invoice.items.forEach(item => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="text-left font-normal" style="padding: 8px 12px; border: 1.5px solid #000;">
          ${escapeHtml(item.description) || "&nbsp;"}
        </td>
        <td class="text-center font-normal" style="padding: 8px 12px; border: 1.5px solid #000; width: 140px;">
          ${item.quantity !== undefined ? item.quantity : 1}
        </td>
        <td class="text-center font-normal" style="padding: 8px 12px; border: 1.5px solid #000; width: 150px;">
          ${item.unitPrice !== undefined ? item.unitPrice : 0}
        </td>
        <td class="text-right font-normal" style="padding: 8px 12px; border: 1.5px solid #000; width: 160px;">
          ${formatRupiah(item.amount)}
        </td>
      `;
      tableBody.appendChild(tr);
    });
  }

  // 4. Total Amount Preview
  const previewTotalAmount = document.getElementById("previewTotalAmount");
  if (previewTotalAmount) {
    previewTotalAmount.innerText = formatRupiah(calculateTotal());
  }

  updateTotalSummary();
}

// ==============================================================================
// CONFIRMATION & UNIFIED PRINT + SYNC WORKFLOW
// ==============================================================================

function openPrintConfirmation() {
  const confirmInvNumber = document.getElementById("confirmInvNumber");
  const confirmInvDate = document.getElementById("confirmInvDate");
  const confirmCustomer = document.getElementById("confirmCustomer");
  const confirmTotal = document.getElementById("confirmTotal");
  const confirmSpreadsheetStatus = document.getElementById("confirmSpreadsheetStatus");

  if (confirmInvNumber) confirmInvNumber.innerText = "#" + (state.invoice.invoiceNumber || "-");
  if (confirmInvDate) confirmInvDate.innerText = state.invoice.invoiceDate || "-";
  if (confirmCustomer) confirmCustomer.innerText = (state.invoice.customerName || "-") + (state.invoice.customerAddress ? " (" + state.invoice.customerAddress + ")" : "");
  if (confirmTotal) confirmTotal.innerText = formatRupiah(calculateTotal());

  if (confirmSpreadsheetStatus) {
    if (state.settings.spreadsheetUrl) {
      confirmSpreadsheetStatus.innerHTML = `
        <span class="text-gray-500">Google Spreadsheet:</span>
        <span class="text-green-600 font-semibold flex items-center gap-1">
          <span class="w-1.5 h-1.5 rounded-full bg-green-500"></span> Terhubung (Akan Direkap)
        </span>
      `;
    } else {
      confirmSpreadsheetStatus.innerHTML = `
        <span class="text-gray-500">Google Spreadsheet:</span>
        <span class="text-amber-600 font-semibold">
          Belum Dikonfigurasi (Hanya Simpan Lokal)
        </span>
      `;
    }
  }

  openModal("modalConfirmPrint");
}

async function executePrintAndSync(shouldSyncToSheets = true) {
  closeModal("modalConfirmPrint");

  const currentSavedNumber = state.invoice.invoiceNumber;

  // 1. Simpan ke database lokal
  saveInvoiceToHistory();

  // 2. Kirim ke Google Spreadsheet jika diminta & URL sudah diatur
  if (shouldSyncToSheets && state.settings.spreadsheetUrl) {
    showToast("Mengirim rekap transaksi ke Google Spreadsheet...", "info");
    try {
      await sendInvoiceToSpreadsheet();
      showToast(`✅ Invoice #${currentSavedNumber} berhasil direkap ke Google Spreadsheet!`, "success");
    } catch (err) {
      console.warn("Gagal kirim ke spreadsheet:", err);
      showToast("Tersimpan di riwayat lokal. Gagal sinkron ke Sheets (Periksa koneksi/URL).", "error");
    }
  } else if (shouldSyncToSheets && !state.settings.spreadsheetUrl) {
    showToast("Invoice disimpan di riwayat lokal. (URL Google Sheets belum diisi)", "info");
  }

  // 3. Picu Cetak PDF (Single-Page A4)
  setTimeout(() => {
    window.print();
  }, 250);
}

// Helper Async Post ke Google Apps Script
async function sendInvoiceToSpreadsheet() {
  const url = state.settings.spreadsheetUrl ? state.settings.spreadsheetUrl.trim() : "";
  if (!url) return;

  const payload = {
    invoiceNumber: state.invoice.invoiceNumber,
    invoiceDate: state.invoice.invoiceDate,
    customerName: state.invoice.customerName,
    customerAddress: state.invoice.customerAddress,
    items: state.invoice.items,
    totalAmount: calculateTotal(),
    notes: state.invoice.notes
  };

  await fetch(url, {
    method: "POST",
    mode: "no-cors",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  // Tandai status sync di riwayat lokal
  const existing = state.history.find(h => h.invoiceNumber === state.invoice.invoiceNumber);
  if (existing) {
    existing.syncedToSheets = true;
    saveToLocalStorage();
    renderHistoryTable();
  }
}

// ==============================================================================
// ACTIONS: NEW INVOICE, SAVE, EXPORT
// ==============================================================================

function createNewInvoice() {
  const nextNum = getNextInvoiceNumber();
  state.invoice = {
    invoiceNumber: nextNum,
    invoiceDate: formatDateIndo(new Date()),
    customerName: "",
    customerAddress: "Di Tempat",
    items: [
      {
        id: generateId(),
        description: "",
        quantity: 1,
        unitPrice: 0,
        amount: 0
      }
    ],
    notes: "Lunas"
  };

  renderForm();
  renderPreview();
  showToast(`Invoice baru #${nextNum} siap diisi!`, "info");
}

function saveInvoiceToHistory() {
  const totalAmount = calculateTotal();
  const invoiceRecord = {
    id: generateId(),
    invoiceNumber: state.invoice.invoiceNumber,
    invoiceDate: state.invoice.invoiceDate,
    customerName: state.invoice.customerName,
    customerAddress: state.invoice.customerAddress,
    items: JSON.parse(JSON.stringify(state.invoice.items)),
    totalAmount: totalAmount,
    notes: state.invoice.notes,
    createdAt: new Date().toISOString(),
    syncedToSheets: false
  };

  const existingIdx = state.history.findIndex(h => h.invoiceNumber === invoiceRecord.invoiceNumber);
  if (existingIdx >= 0) {
    state.history[existingIdx] = invoiceRecord;
  } else {
    state.history.unshift(invoiceRecord);
  }

  saveToLocalStorage();
  renderHistoryTable();
}

async function testSpreadsheetConnection() {
  const inputUrl = document.getElementById("inputSpreadsheetUrl");
  const url = inputUrl ? inputUrl.value.trim() : "";

  if (!url) {
    showToast("Harap masukkan URL Web App Google Apps Script!", "error");
    return;
  }

  const btn = document.getElementById("btnTestConnection");
  if (btn) btn.innerHTML = `<span class="animate-spin mr-2">⏳</span> Menguji...`;

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (data && data.status === "success") {
      showToast("✅ Berhasil terhubung ke Google Spreadsheet!", "success");
      const statusEl = document.getElementById("connectionStatusMsg");
      if (statusEl) {
        statusEl.className = "text-sm text-green-600 font-semibold mt-2";
        statusEl.innerText = "● Terhubung: " + data.message;
      }
    } else {
      showToast("Menerima respon dari script tapi format belum sesuai.", "info");
    }
  } catch (err) {
    showToast("Uji koneksi selesai (Jika URL benar, endpoint siap menerima pengiriman data).", "info");
  } finally {
    if (btn) btn.innerHTML = "Tes Koneksi";
  }
}

function saveSettings() {
  const inputUrl = document.getElementById("inputSpreadsheetUrl");
  const checkAutoSync = document.getElementById("checkAutoSync");

  state.settings.spreadsheetUrl = inputUrl ? inputUrl.value.trim() : "";
  state.settings.autoSyncOnPrint = checkAutoSync ? checkAutoSync.checked : true;

  saveToLocalStorage();
  updateSyncStatusIndicator();
  closeModal("modalSettings");
  showToast("Pengaturan Google Sheets berhasil disimpan!", "success");
}

function updateSyncStatusIndicator() {
  const indicator = document.getElementById("headerSyncIndicator");
  if (!indicator) return;

  if (state.settings.spreadsheetUrl) {
    indicator.innerHTML = `
      <span class="flex items-center gap-1.5 text-xs text-green-700 bg-green-50 border border-green-200 px-2.5 py-1 rounded-full font-medium">
        <span class="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
        Spreadsheet Terhubung
      </span>
    `;
  } else {
    indicator.innerHTML = `
      <span class="flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full font-medium">
        <span class="w-2 h-2 rounded-full bg-amber-500"></span>
        Spreadsheet Belum Diatur
      </span>
    `;
  }
}

// ==============================================================================
// RIWAYAT INVOICE (LOCAL DATABASE)
// ==============================================================================

function renderHistoryTable() {
  const tbody = document.getElementById("historyTableBody");
  const countBadge = document.getElementById("historyCountBadge");
  if (countBadge) countBadge.innerText = state.history.length;

  if (!tbody) return;

  if (state.history.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="px-4 py-8 text-center text-gray-400">
          Belum ada riwayat invoice yang tersimpan.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = "";
  state.history.forEach((rec) => {
    const tr = document.createElement("tr");
    tr.className = "hover:bg-gray-50 border-b border-gray-100 transition text-sm";
    tr.innerHTML = `
      <td class="px-4 py-3 font-semibold text-gray-900">${rec.invoiceNumber}</td>
      <td class="px-4 py-3 text-gray-600">${rec.invoiceDate}</td>
      <td class="px-4 py-3 text-gray-800">${escapeHtml(rec.customerName)}</td>
      <td class="px-4 py-3 font-bold text-gray-900 text-right">${formatRupiah(rec.totalAmount)}</td>
      <td class="px-4 py-3 text-center">
        ${rec.syncedToSheets ? 
          `<span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">Terekap</span>` : 
          `<span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-600">Lokal</span>`
        }
      </td>
      <td class="px-4 py-3 text-right">
        <div class="flex items-center justify-end gap-2">
          <button 
            type="button" 
            onclick="loadInvoiceFromHistory('${rec.invoiceNumber}')" 
            class="text-blue-600 hover:text-blue-800 font-medium text-xs bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded transition"
            title="Buka & Cetak"
          >
            Buka
          </button>
          <button 
            type="button" 
            onclick="deleteInvoiceFromHistory('${rec.invoiceNumber}')" 
            class="text-red-500 hover:text-red-700 font-medium text-xs bg-red-50 hover:bg-red-100 p-1 rounded transition"
            title="Hapus"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
            </svg>
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function loadInvoiceFromHistory(invNumber) {
  const rec = state.history.find(h => h.invoiceNumber === invNumber);
  if (!rec) return;

  state.invoice = {
    invoiceNumber: rec.invoiceNumber,
    invoiceDate: rec.invoiceDate,
    customerName: rec.customerName,
    customerAddress: rec.customerAddress,
    items: JSON.parse(JSON.stringify(rec.items)),
    notes: rec.notes || "Lunas"
  };

  renderForm();
  renderPreview();
  closeModal("modalHistory");
  showToast(`Invoice #${rec.invoiceNumber} berhasil dimuat!`, "success");
}

function deleteInvoiceFromHistory(invNumber) {
  if (!confirm(`Yakin ingin menghapus riwayat invoice #${invNumber}?`)) return;

  state.history = state.history.filter(h => h.invoiceNumber !== invNumber);
  saveToLocalStorage();
  renderHistoryTable();
  showToast(`Invoice #${invNumber} dihapus dari riwayat.`, "info");
}

function exportHistoryToCSV() {
  if (state.history.length === 0) {
    showToast("Belum ada riwayat untuk diekspor!", "info");
    return;
  }

  let csvContent = "data:text/csv;charset=utf-8,";
  csvContent += "No. Invoice,Tanggal,Nama Pelanggan,Keterangan/Alamat,Total Tagihan (Rp),Rincian Item,Status Rekap\r\n";

  state.history.forEach(row => {
    const itemsText = row.items.map(i => `${i.description} (${i.quantity}x @ ${i.unitPrice})`).join("; ");
    const line = [
      `"${row.invoiceNumber}"`,
      `"${row.invoiceDate}"`,
      `"${escapeCsv(row.customerName)}"`,
      `"${escapeCsv(row.customerAddress)}"`,
      `"${row.totalAmount}"`,
      `"${escapeCsv(itemsText)}"`,
      `"${row.syncedToSheets ? 'Terekap Sheets' : 'Lokal'}"`
    ].join(",");
    csvContent += line + "\r\n";
  });

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `Rekap_Invoice_${new Date().toISOString().slice(0,10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  showToast("File CSV Rekap berhasil diunduh!", "success");
}

// ==============================================================================
// MODAL CONTROLLERS & HELPERS
// ==============================================================================

function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove("hidden");
    modal.classList.add("flex");
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  }
}

function showToast(message, type = "info") {
  const container = document.getElementById("toastContainer");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span>${escapeHtml(message)}</span>
    <button class="ml-3 text-white opacity-80 hover:opacity-100" onclick="this.parentElement.remove()">✕</button>
  `;
  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 4000);
}

// Helper Format Tanggal Indonesia: DD/MM/YYYY
function formatDateIndo(date) {
  const d = new Date(date);
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

// Helper Format Rupiah
function formatRupiah(angka) {
  const num = Number(angka) || 0;
  return "Rp " + num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

// Helper Generate ID Unik
function generateId() {
  return "item_" + Math.random().toString(36).substr(2, 9);
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function escapeCsv(str) {
  if (!str) return "";
  return String(str).replace(/"/g, '""');
}

// Ekspos fungsi global untuk event onclick inline pada HTML
window.openModal = openModal;
window.closeModal = closeModal;
window.loadInvoiceFromHistory = loadInvoiceFromHistory;
window.deleteInvoiceFromHistory = deleteInvoiceFromHistory;
window.openPrintConfirmation = openPrintConfirmation;
