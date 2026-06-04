# POS Cashier Engine - Implementation Plan

**Version**: 1.0.0  
**Scope**: Real-world Accurate POS-like Cashier Engine  
**Status**: Architecture & Design Phase
docker compose down && docker compose build --no-cache && docker compose up -d
---

## Table of Contents

1. [POS Features Breakdown](#pos-features-breakdown)
2. [Services Architecture](#services-architecture)
3. [Zustand Stores Design](#zustand-stores-design)
4. [Custom Hooks](#custom-hooks)
5. [Transaction Engine](#transaction-engine)
6. [Payment Engine](#payment-engine)
7. [Discount & Tax Engine](#discount--tax-engine)
8. [Offline Sync Architecture](#offline-sync-architecture)
9. [Receipt & Printing](#receipt--printing)
10. [Real-time Optimization](#real-time-optimization)
11. [Implementation Checklist](#implementation-checklist)

---

## POS Features Breakdown

### Core Cashier Features

#### 1. **Barcode Scanner**
**Purpose**: Quick product entry via barcode scanning  
**Implementation**:
- Keyboard input interception (barcode scanners simulate keyboard input)
- Product lookup by barcode
- Automatic quantity increment if duplicate
- Visual feedback & audio confirmation
- Error handling for invalid barcodes

**Data Flow**:
```
Barcode Scanner Input
    ↓
useBarcode Hook
    ↓
Validate barcode format
    ↓
API: getProductByBarcode(barcode)
    ↓
Add to cart (Cart Store)
    ↓
Update UI (POS Component)
```

#### 2. **Keyboard Shortcuts**
**Purpose**: Fast operations without mouse  
**Shortcuts**:
```
F1  - New Transaction
F2  - Hold Transaction
F3  - Recall Transaction
F4  - Customer Search
F5  - Discount Modal
F6  - Payment Modal
F7  - Print Last Receipt
F8  - Offline Mode
F9  - Shift Management
F10 - Settings
Ctrl+Z - Undo Last Item
Ctrl+C - Clear Cart
Ctrl+P - Print
Ctrl+S - Save Draft
```

#### 3. **Real-time Cart Calculation**
**Purpose**: Instant calculation of totals, tax, discount  
**Features**:
- Item-level calculation (unit price × quantity)
- Running subtotal
- Tax calculation per item or total
- Discount application (percentage or fixed)
- Change calculation
- Optimized for performance (memoization, batching)

#### 4. **Discount Engine**
**Purpose**: Apply multiple discount types  
**Discount Types**:
- **Percentage Discount**: e.g., 10% off
- **Fixed Discount**: e.g., Rp 50,000 off
- **Product Discount**: Specific product discount
- **Category Discount**: All items in category
- **Member Discount**: Customer-specific discount
- **Volume Discount**: Tiered based on quantity
- **Promotional Discount**: Time-limited promotions
- **Bundle Discount**: Multi-product bundles

**Discount Application**:
```
Apply to: Subtotal or Individual Items
Priority: Manual > Automatic > Loyalty
Limit: Max discounts per transaction
Validation: Min purchase required
Stacking: Single or multiple discounts allowed
```

#### 5. **Tax Engine**
**Purpose**: Calculate taxes correctly  
**Tax Types**:
- **VAT (Value-Added Tax)**: Standard 10% or custom rate
- **Service Tax**: Additional tax on services
- **Multiple Taxes**: Can apply multiple tax rates
- **Inclusive/Exclusive**: Tax included or added to price

**Tax Calculation**:
```
If tax_inclusive:
  unit_price = (listed_price / (1 + tax_rate))
Else:
  tax_amount = unit_price × tax_rate
```

#### 6. **Multi-Payment Support**
**Purpose**: Accept multiple payment methods in single transaction  
**Payment Methods**:
- **Cash**: Physical money
- **Card**: Debit/Credit (VISA, Mastercard)
- **QRIS**: Indonesia standard QR code
- **Bank Transfer**: Online banking
- **E-Wallet**: OVO, GoPay, DANA, LinkAja
- **Cheque**: Post-dated cheques
- **Credit**: Customer account credit

**Multi-Payment Example**:
```
Total: Rp 1,000,000
Payment 1: Cash Rp 600,000
Payment 2: Card Rp 400,000
Status: PAID ✓
```

#### 7. **Split Payment**
**Purpose**: Divide single transaction among customers  
**Calculation**:
```
Item 1 (Rp 500K) - Customer A
Item 2 (Rp 500K) - Customer B

Generate two receipts
Update inventory once (combined)
```

#### 8. **Receipt Printing**
**Purpose**: Professional receipt output  
**Receipt Types**:
- **Text Receipt**: Thermal printer (80mm, 58mm)
- **HTML Receipt**: Email or web display
- **PDF Receipt**: Archival or customer email

**Receipt Components**:
- Header: Store info, logo
- Items: Barcode, description, qty, price
- Totals: Subtotal, tax, discount, total
- Payment: Method, amount, change
- Footer: Transaction number, date/time, cashier

#### 9. **Thermal Printer Support**
**Purpose**: Direct printing to thermal printer  
**Implementation**:
- ESC/POS command support
- Paper width auto-detection (80mm, 58mm)
- Image/QR code printing
- Cut paper command
- Network printer support
- USB printer support
- Printer status monitoring

#### 10. **Hold Transaction**
**Purpose**: Pause transaction and complete later  
**Features**:
- Save transaction state
- Customer reference
- Hold reason
- Time limit (configurable)
- Hold transaction list
- Automatic expiration

#### 11. **Recall Transaction**
**Purpose**: Retrieve held transactions  
**Features**:
- Search by receipt number
- Search by customer
- Time-filtered list
- Transaction details preview
- Resume from hold

#### 12. **Offline Mode**
**Purpose**: Continue operations when disconnected  
**Features**:
- Detect connectivity loss
- Queue transactions locally
- Continue normal UI operations
- Stock validation using local cache
- Sync when connection restored
- Conflict resolution

#### 13. **Sync Queue**
**Purpose**: Reliable synchronization of offline transactions  
**Architecture**:
```
Offline Transaction
    ↓
Queue in localStorage
    ↓
Store internal state
    ↓
Show "Sync Pending"
    ↓
Connection detected
    ↓
Send queue to server
    ↓
Batch process on backend
    ↓
Validate stock, permissions
    ↓
Persist to database
    ↓
Return results
    ↓
Update local state
    ↓
Clear queue
```

#### 14. **Optimistic Updates**
**Purpose**: Instant UI feedback while syncing  
**Strategy**:
```
User Action
    ↓
Update UI immediately (optimistic)
    ↓
Send to server (async)
    ↓
Server confirms? ✓
    └─ Keep UI update
    │
    └─ Server rejects? ✗
       └─ Rollback UI
       └─ Show error message
       └─ Offer retry
```

#### 15. **Cashier Shift Management**
**Purpose**: Track cashier's daily operations  
**Shift Cycle**:
```
Opening
├─ Cashier ID
├─ Opening Balance
├─ Date & Time
│
Operations
├─ Transactions (credit)
├─ Expenses (debit)
├─ Returns/Voids
│
Closing
├─ Total Cash Collected
├─ Total Expected
├─ Variance
├─ Closing Balance
├─ Closing Time
```

**Shift Report**:
```
Opening Balance: Rp 1,000,000
+ Transactions: Rp 5,000,000
- Returns: Rp 200,000
- Expenses: Rp 100,000
─────────────────────
Expected: Rp 5,700,000
─────────────────────
Actual Count: Rp 5,700,000
Variance: Rp 0 ✓
```

#### 16. **Opening & Closing Balance**
**Purpose**: Reconcile cash at shift start/end  
**Opening**:
- Cashier declares opening balance
- Photo/confirmation
- System records opening balance

**Closing**:
- Actual cash count
- System calculates expected
- Variance analysis
- Over/under reporting
- Approval workflow

#### 17. **Transaction Rollback**
**Purpose**: Undo operations safely  
**Scenarios**:
- Void transaction (before payment)
- Refund transaction (after payment)
- Partial refund
- Return items to inventory
- Reverse payments

**State Management**:
```
ORIGINAL
├─ Cart state
├─ Stock levels
├─ Payment records
│
↓ (Rollback)
│
REVERSED
├─ Transaction marked VOID/REFUNDED
├─ Stock restored
├─ Payment reversed
└─ Audit log recorded
```

#### 18. **Stock Deduction**
**Purpose**: Update inventory after sale  
**Process**:
```
1. Add item to cart
   └─ Virtual deduction (optimistic)

2. Validate stock
   └─ Check remaining stock

3. Complete transaction
   └─ Create StockMovement record

4. Update Inventory
   └─ Actual deduction in DB
   └─ Trigger real-time update
```

#### 19. **Stock Validation**
**Purpose**: Prevent overselling  
**Validation Points**:
1. **At Add**: Check available stock
2. **At Checkout**: Final validation
3. **At Payment**: Final check before commit
4. **Real-time**: Check against concurrent sales

**Error Handling**:
```
Available: 5 units
Requested: 10 units
    ↓
Show: "Only 5 available"
    ↓
Options:
├─ Reduce quantity to 5
├─ Remove item
└─ Continue as partial
```

#### 20. **Customer Membership**
**Purpose**: Loyalty program & benefits  
**Features**:
- Member search by phone/ID
- Member discount application
- Membership tier system
- Birthday discounts
- Anniversary rewards
- Referral bonuses

#### 21. **Loyalty Points**
**Purpose**: Reward customer purchases  
**System**:
```
Points Calculation:
  points = (subtotal / 1000) × point_rate

Accumulation:
  Points stored in customer record
  Can be redeemed for discounts

Redemption:
  points_to_discount = loyalty_points × point_value

Example:
  Customer has 500 points
  Point value: Rp 100 per point
  Redeem 500 points = Rp 50,000 discount
```

---

## Services Architecture

### POS Services Layer

```typescript
// src/features/pos/services/pos.service.ts
class POSService {
  // Transaction operations
  createTransaction(): Promise<Transaction>
  holdTransaction(transactionId: string): Promise<void>
  recallTransaction(transactionId: string): Promise<Transaction>
  voidTransaction(transactionId: string): Promise<void>
  
  // Cart operations
  addToCart(product: Product, quantity: number): void
  removeFromCart(productId: string): void
  updateCartItem(productId: string, quantity: number): void
  
  // Calculations
  calculateCartTotals(): CartTotals
  applyDiscount(discount: Discount): void
  removeDiscount(): void
  
  // Checkout
  validateCheckout(): ValidationResult
  completeTransaction(): Promise<Transaction>
  
  // Receipt
  generateReceipt(): ReceiptData
  printReceipt(printerType: 'thermal' | 'network'): Promise<void>
}
```

### Payment Service

```typescript
// src/features/pos/services/payment.service.ts
class PaymentService {
  // Multi-payment
  addPayment(method: PaymentMethod, amount: number): void
  removePayment(paymentId: string): void
  calculateChange(): number
  
  // Split payment
  splitPayment(portions: PaymentPortion[]): PaymentResult
  
  // Validation
  validatePayment(): boolean
  checkPaymentMethods(): AvailableMethod[]
  
  // Processing
  processPayment(payment: Payment): Promise<PaymentResponse>
  refundPayment(paymentId: string): Promise<RefundResult>
}
```

### Discount Service

```typescript
// src/features/pos/services/discount.service.ts
class DiscountService {
  // Discount calculation
  calculateDiscount(type: DiscountType, value: number, amount: number): number
  calculatePercentageDiscount(percentage: number, amount: number): number
  calculateFixedDiscount(amount: number, maxDiscount: number): number
  
  // Member discount
  getMemberDiscount(customerId: string): Discount | null
  
  // Loyalty points
  calculateLoyaltyPoints(amount: number, customer: Customer): number
  redeemLoyaltyPoints(customer: Customer, points: number): number
  
  // Validation
  isDiscountValid(discount: Discount): boolean
  canApplyDiscount(discount: Discount): boolean
}
```

### Tax Service

```typescript
// src/features/pos/services/tax.service.ts
class TaxService {
  // Tax calculation
  calculateTax(amount: number, taxRate: number): number
  calculateTotalTax(items: CartItem[]): number
  
  // Multi-tax
  calculateMultipleTaxes(amount: number, taxes: Tax[]): TaxBreakdown
  
  // Exemption
  isTaxExempt(product: Product, customer?: Customer): boolean
  calculateExemptedAmount(product: Product, amount: number): number
}
```

### Offline Sync Service

```typescript
// src/features/pos/services/offline-sync.service.ts
class OfflineSyncService {
  // Queue management
  queueTransaction(transaction: Transaction): void
  getQueuedTransactions(): Transaction[]
  clearQueue(): void
  
  // Sync
  syncQueue(): Promise<SyncResult>
  syncTransaction(transaction: Transaction): Promise<TransactionResult>
  
  // Conflict resolution
  resolveConflict(local: Transaction, remote: Transaction): ConflictResult
  
  // Status
  getSyncStatus(): SyncStatus
  onSyncProgress(callback: (progress: SyncProgress) => void): void
}
```

### Receipt Service

```typescript
// src/features/pos/services/receipt.service.ts
class ReceiptService {
  // Generation
  generateReceiptData(transaction: Transaction): ReceiptData
  formatReceiptText(transaction: Transaction): string
  formatReceiptHTML(transaction: Transaction): string
  
  // Printing
  printThermal(transactionId: string, width: 80 | 58): Promise<PrintResult>
  printNetwork(transactionId: string, printerUrl: string): Promise<PrintResult>
  printPDF(transactionId: string): Promise<Buffer>
  
  // Storage
  saveReceipt(receipt: Receipt): Promise<void>
  getReceiptHistory(filters: ReceiptFilters): Promise<Receipt[]>
}
```

---

## Zustand Stores Design

### POS Store

```typescript
// src/features/pos/stores/pos.store.ts

interface POSState {
  // Current transaction
  currentTransaction: Transaction | null;
  isTransactionOpen: boolean;
  
  // Held transactions
  heldTransactions: Transaction[];
  
  // Selected customer
  selectedCustomer: Customer | null;
  
  // Cashier shift
  cashierShift: CashierShift | null;
  
  // UI state
  selectedPaymentMethod: PaymentMethod | null;
  printPreview: ReceiptData | null;
  isProcessing: boolean;
  error: Error | null;
  
  // Actions
  startTransaction: () => void;
  holdTransaction: (reason?: string) => void;
  recallTransaction: (transactionId: string) => Promise<void>;
  selectCustomer: (customer: Customer | null) => void;
  startCashierShift: (openingBalance: number) => Promise<void>;
  endCashierShift: () => Promise<ShiftSummary>;
  
  // Utility
  clearError: () => void;
  reset: () => void;
}

export const usePOSStore = create<POSState>((set, get) => ({
  currentTransaction: null,
  isTransactionOpen: false,
  heldTransactions: [],
  selectedCustomer: null,
  cashierShift: null,
  selectedPaymentMethod: null,
  printPreview: null,
  isProcessing: false,
  error: null,
  
  startTransaction: () => set({
    currentTransaction: {
      id: generateId(),
      number: generateReceiptNumber(),
      items: [],
      subtotal: 0,
      taxAmount: 0,
      discountAmount: 0,
      totalAmount: 0,
      status: 'OPEN',
      payments: [],
      createdAt: new Date(),
    },
    isTransactionOpen: true,
    error: null,
  }),
  
  holdTransaction: (reason?: string) => {
    const { currentTransaction } = get();
    if (!currentTransaction) return;
    
    set({
      heldTransactions: [...get().heldTransactions, {
        ...currentTransaction,
        status: 'HOLD',
        holdReason: reason,
        heldAt: new Date(),
      }],
      currentTransaction: null,
      isTransactionOpen: false,
    });
  },
  
  recallTransaction: async (transactionId: string) => {
    const { heldTransactions } = get();
    const transaction = heldTransactions.find(t => t.id === transactionId);
    
    if (!transaction) {
      set({ error: new Error('Transaction not found') });
      return;
    }
    
    set({
      currentTransaction: { ...transaction, status: 'OPEN' },
      isTransactionOpen: true,
      heldTransactions: heldTransactions.filter(t => t.id !== transactionId),
    });
  },
  
  selectCustomer: (customer) => set({ selectedCustomer: customer }),
  
  startCashierShift: async (openingBalance) => {
    try {
      set({ isProcessing: true });
      const cashierShift = await POSService.startCashierShift(openingBalance);
      set({ cashierShift, isProcessing: false });
    } catch (error) {
      set({ error: error as Error, isProcessing: false });
    }
  },
  
  endCashierShift: async () => {
    try {
      set({ isProcessing: true });
      const summary = await POSService.endCashierShift(get().cashierShift!.id);
      set({ cashierShift: null, isProcessing: false });
      return summary;
    } catch (error) {
      set({ error: error as Error, isProcessing: false });
      throw error;
    }
  },
  
  clearError: () => set({ error: null }),
  reset: () => set({
    currentTransaction: null,
    isTransactionOpen: false,
    heldTransactions: [],
    selectedCustomer: null,
    selectedPaymentMethod: null,
    printPreview: null,
    isProcessing: false,
    error: null,
  }),
}));
```

### Cart Store

```typescript
// src/features/pos/stores/cart.store.ts

interface CartState {
  items: CartItem[];
  subtotal: number;
  totalTax: number;
  totalDiscount: number;
  total: number;
  appliedDiscounts: Discount[];
  
  // Actions
  addItem: (product: Product, quantity: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  applyDiscount: (discount: Discount) => void;
  removeDiscount: (discountId: string) => void;
  clearCart: () => void;
  recalculateTotals: () => void;
  
  // Getters
  getItemCount: () => number;
  getItemByProduct: (productId: string) => CartItem | undefined;
  canApplyDiscount: (discount: Discount) => boolean;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  subtotal: 0,
  totalTax: 0,
  totalDiscount: 0,
  total: 0,
  appliedDiscounts: [],
  
  addItem: (product, quantity) => {
    const { items } = get();
    const existing = items.find(i => i.productId === product.id);
    
    if (existing) {
      // Increment quantity
      const updated = items.map(i =>
        i.productId === product.id
          ? { ...i, quantity: i.quantity + quantity }
          : i
      );
      set({ items: updated });
    } else {
      // Add new item
      const newItem: CartItem = {
        productId: product.id,
        productName: product.name,
        quantity,
        unitPrice: product.sellingPrice,
        discount: 0,
        tax: 0,
        subtotal: product.sellingPrice * quantity,
      };
      set({ items: [...items, newItem] });
    }
    
    get().recalculateTotals();
  },
  
  removeItem: (productId) => {
    set(state => ({
      items: state.items.filter(i => i.productId !== productId),
    }));
    get().recalculateTotals();
  },
  
  updateQuantity: (productId, quantity) => {
    if (quantity <= 0) {
      get().removeItem(productId);
      return;
    }
    
    set(state => ({
      items: state.items.map(i =>
        i.productId === productId
          ? {
              ...i,
              quantity,
              subtotal: i.unitPrice * quantity,
            }
          : i
      ),
    }));
    get().recalculateTotals();
  },
  
  applyDiscount: (discount) => {
    const { appliedDiscounts, total } = get();
    
    if (get().canApplyDiscount(discount)) {
      set({
        appliedDiscounts: [...appliedDiscounts, discount],
      });
      get().recalculateTotals();
    }
  },
  
  removeDiscount: (discountId) => {
    set(state => ({
      appliedDiscounts: state.appliedDiscounts.filter(d => d.id !== discountId),
    }));
    get().recalculateTotals();
  },
  
  clearCart: () => set({
    items: [],
    appliedDiscounts: [],
    subtotal: 0,
    totalTax: 0,
    totalDiscount: 0,
    total: 0,
  }),
  
  recalculateTotals: () => {
    const { items, appliedDiscounts } = get();
    
    // Calculate subtotal
    const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
    
    // Calculate tax
    const totalTax = items.reduce((sum, item) => sum + (item.tax || 0), 0);
    
    // Calculate discount
    const totalDiscount = appliedDiscounts.reduce((sum, d) => {
      const discountAmount = d.type === 'PERCENTAGE'
        ? (subtotal * d.value) / 100
        : d.value;
      return sum + Math.min(discountAmount, subtotal);
    }, 0);
    
    // Calculate total
    const total = subtotal + totalTax - totalDiscount;
    
    set({
      subtotal,
      totalTax,
      totalDiscount,
      total: Math.max(0, total),
    });
  },
  
  getItemCount: () => get().items.length,
  
  getItemByProduct: (productId) =>
    get().items.find(i => i.productId === productId),
  
  canApplyDiscount: (discount) => {
    const { subtotal, appliedDiscounts } = get();
    return subtotal >= (discount.minPurchase || 0) &&
      !appliedDiscounts.some(d => d.id === discount.id);
  },
}));
```

### Sync Store

```typescript
// src/features/pos/stores/sync.store.ts

interface SyncState {
  isOnline: boolean;
  syncQueue: QueuedTransaction[];
  isSyncing: boolean;
  lastSyncTime: Date | null;
  syncError: Error | null;
  syncProgress: SyncProgress;
  
  // Actions
  addToQueue: (transaction: Transaction) => void;
  startSync: () => Promise<void>;
  setOnlineStatus: (status: boolean) => void;
  getSyncStatus: () => SyncStatus;
  clearQueue: () => void;
  retrySync: () => Promise<void>;
  
  // Listeners
  onSync: (callback: (result: SyncResult) => void) => () => void;
}

export const useSyncStore = create<SyncState>((set, get) => ({
  isOnline: navigator.onLine,
  syncQueue: [],
  isSyncing: false,
  lastSyncTime: null,
  syncError: null,
  syncProgress: { completed: 0, total: 0 },
  
  addToQueue: (transaction) => {
    const queued: QueuedTransaction = {
      id: transaction.id,
      data: transaction,
      enqueuedAt: new Date(),
      attempts: 0,
      lastError: null,
    };
    set(state => ({
      syncQueue: [...state.syncQueue, queued],
    }));
  },
  
  startSync: async () => {
    const { syncQueue, isOnline } = get();
    
    if (!isOnline || syncQueue.length === 0) return;
    
    set({ isSyncing: true, syncError: null });
    
    try {
      for (let i = 0; i < syncQueue.length; i++) {
        const queued = syncQueue[i];
        set({ syncProgress: { completed: i, total: syncQueue.length } });
        
        try {
          const result = await OfflineSyncService.syncTransaction(queued.data);
          // Remove from queue on success
          set(state => ({
            syncQueue: state.syncQueue.filter(t => t.id !== queued.id),
          }));
        } catch (error) {
          // Mark for retry
          set(state => ({
            syncQueue: state.syncQueue.map(t =>
              t.id === queued.id
                ? {
                    ...t,
                    attempts: t.attempts + 1,
                    lastError: error as Error,
                  }
                : t
            ),
          }));
        }
      }
      
      set({
        isSyncing: false,
        lastSyncTime: new Date(),
        syncProgress: { completed: 0, total: 0 },
      });
    } catch (error) {
      set({
        isSyncing: false,
        syncError: error as Error,
        syncProgress: { completed: 0, total: 0 },
      });
    }
  },
  
  setOnlineStatus: (status) => {
    set({ isOnline: status });
    if (status) {
      get().startSync();
    }
  },
  
  getSyncStatus: () => ({
    isOnline: get().isOnline,
    isSyncing: get().isSyncing,
    queueLength: get().syncQueue.length,
    lastSyncTime: get().lastSyncTime,
    error: get().syncError,
  }),
  
  clearQueue: () => set({ syncQueue: [] }),
  
  retrySync: async () => {
    const { syncQueue } = get();
    const failedItems = syncQueue.filter(t => t.attempts > 0);
    if (failedItems.length > 0) {
      await get().startSync();
    }
  },
  
  onSync: (callback) => {
    const unsubscribe = useSyncStore.subscribe(
      (state) => ({ isSyncing: state.isSyncing, syncQueue: state.syncQueue }),
      ({ isSyncing, syncQueue }) => {
        if (!isSyncing && syncQueue.length === 0) {
          callback({ success: true, processed: 0 });
        }
      }
    );
    return unsubscribe;
  },
}));
```

---

## Custom Hooks

### useCartCalculation

```typescript
// src/features/pos/hooks/useCartCalculation.ts

interface CartCalculation {
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  change: number;
  itemCount: number;
}

export const useCartCalculation = (
  cart: CartState,
  paidAmount: number = 0
): CartCalculation => {
  return useMemo(() => {
    const { items, totalTax, totalDiscount, total } = cart;
    
    return {
      subtotal: items.reduce((sum, item) => sum + item.subtotal, 0),
      taxAmount: totalTax,
      discountAmount: totalDiscount,
      totalAmount: total,
      change: Math.max(0, paidAmount - total),
      itemCount: items.length,
    };
  }, [cart, paidAmount]);
};
```

### usePaymentProcessing

```typescript
// src/features/pos/hooks/usePaymentProcessing.ts

interface UsePaymentProcessing {
  payments: Payment[];
  totalPaid: number;
  change: number;
  isComplete: boolean;
  
  addPayment: (method: PaymentMethod, amount: number) => void;
  removePayment: (paymentId: string) => void;
  calculateChange: (totalAmount: number) => number;
  validatePayments: (totalAmount: number) => boolean;
}

export const usePaymentProcessing = (totalAmount: number): UsePaymentProcessing => {
  const [payments, setPayments] = useState<Payment[]>([]);
  
  const totalPaid = useMemo(
    () => payments.reduce((sum, p) => sum + p.amount, 0),
    [payments]
  );
  
  const change = useMemo(
    () => Math.max(0, totalPaid - totalAmount),
    [totalPaid, totalAmount]
  );
  
  const isComplete = totalPaid >= totalAmount;
  
  const addPayment = useCallback((method: PaymentMethod, amount: number) => {
    if (amount > 0 && totalPaid + amount >= totalAmount) {
      setPayments(prev => [...prev, {
        id: generateId(),
        method,
        amount: Math.min(amount, totalAmount - totalPaid),
        timestamp: new Date(),
      }]);
    }
  }, [totalAmount, totalPaid]);
  
  const removePayment = useCallback((paymentId: string) => {
    setPayments(prev => prev.filter(p => p.id !== paymentId));
  }, []);
  
  const calculateChange = useCallback((total: number) => {
    return Math.max(0, totalPaid - total);
  }, [totalPaid]);
  
  const validatePayments = useCallback((total: number) => {
    return totalPaid >= total;
  }, [totalPaid]);
  
  return {
    payments,
    totalPaid,
    change,
    isComplete,
    addPayment,
    removePayment,
    calculateChange,
    validatePayments,
  };
};
```

### useBarcodeScan

```typescript
// src/features/pos/hooks/useBarcodeScan.ts

interface UseBarcodeConfig {
  onScanned?: (product: Product) => void;
  onError?: (error: Error) => void;
  debounceMs?: number;
}

export const useBarcodeScan = ({
  onScanned,
  onError,
  debounceMs = 100,
}: UseBarcodeConfig = {}) => {
  const [barcode, setBarcode] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const barcodeTimeoutRef = useRef<NodeJS.Timeout>();
  
  const handleBarcodeInput = useCallback(async (scannedBarcode: string) => {
    try {
      setIsScanning(true);
      const product = await APIClient.getProductByBarcode(scannedBarcode);
      
      if (product) {
        onScanned?.(product);
        setBarcode('');
      } else {
        onError?.(new Error('Product not found'));
      }
    } catch (error) {
      onError?.(error as Error);
    } finally {
      setIsScanning(false);
    }
  }, [onScanned, onError]);
  
  useEffect(() => {
    const handleKeypress = (event: KeyboardEvent) => {
      // Check if input is not focused
      if (
        event.target === document.body &&
        event.key !== 'Enter'
      ) {
        setBarcode(prev => prev + event.key);
        
        clearTimeout(barcodeTimeoutRef.current);
        barcodeTimeoutRef.current = setTimeout(() => {
          if (barcode.length > 0) {
            handleBarcodeInput(barcode);
          }
        }, debounceMs);
      }
    };
    
    window.addEventListener('keypress', handleKeypress);
    return () => {
      window.removeEventListener('keypress', handleKeypress);
      clearTimeout(barcodeTimeoutRef.current);
    };
  }, [barcode, debounceMs, handleBarcodeInput]);
  
  return {
    barcode,
    isScanning,
    handleBarcodeInput,
    resetBarcode: () => setBarcode(''),
  };
};
```

### useKeyboardShortcuts

```typescript
// src/features/pos/hooks/useKeyboardShortcuts.ts

interface ShortcutMap {
  [key: string]: () => void | Promise<void>;
}

export const useKeyboardShortcuts = (shortcuts: ShortcutMap) => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Get key combination (e.g., "F1", "Ctrl+Z")
      const keys: string[] = [];
      
      if (event.ctrlKey) keys.push('Ctrl');
      if (event.shiftKey) keys.push('Shift');
      if (event.altKey) keys.push('Alt');
      
      const key = event.key === 'Enter' ? 'Enter' : event.key.toUpperCase();
      if (!['CONTROL', 'SHIFT', 'ALT'].includes(key)) {
        keys.push(key);
      }
      
      const combination = keys.join('+');
      
      if (shortcuts[combination]) {
        event.preventDefault();
        shortcuts[combination]();
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcuts]);
};
```

### useOfflineSync

```typescript
// src/features/pos/hooks/useOfflineSync.ts

export const useOfflineSync = () => {
  const { isOnline, syncQueue, isSyncing, addToQueue, startSync } = useSyncStore();
  
  useEffect(() => {
    const handleOnline = () => {
      useSyncStore.setState({ isOnline: true });
      startSync();
    };
    
    const handleOffline = () => {
      useSyncStore.setState({ isOnline: false });
    };
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [startSync]);
  
  return {
    isOnline,
    syncQueue,
    isSyncing,
    addToQueue,
    startSync,
  };
};
```

### useOptimisticUpdate

```typescript
// src/features/pos/hooks/useOptimisticUpdate.ts

export const useOptimisticUpdate = <T,>(
  initialState: T,
  updateFn: (newState: T) => Promise<T>,
  rollbackFn?: (previousState: T) => void
) => {
  const [state, setState] = useState(initialState);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  
  const update = useCallback(
    async (newState: T) => {
      const previousState = state;
      
      try {
        // Optimistic update
        setState(newState);
        setIsLoading(true);
        setError(null);
        
        // Server update
        const result = await updateFn(newState);
        setState(result);
      } catch (err) {
        // Rollback
        setState(previousState);
        rollbackFn?.(previousState);
        setError(err as Error);
      } finally {
        setIsLoading(false);
      }
    },
    [state, updateFn, rollbackFn]
  );
  
  return {
    state,
    isLoading,
    error,
    update,
    setState,
  };
};
```

---

## Transaction Engine

### Transaction Flow

```typescript
// src/features/pos/services/transaction.service.ts

class TransactionEngine {
  async createTransaction(transactionData: Partial<Transaction>): Promise<Transaction> {
    // 1. Validate input
    // 2. Check stock availability
    // 3. Create transaction record
    // 4. Create transaction items
    // 5. Calculate totals
    // 6. Return transaction
  }
  
  async holdTransaction(transactionId: string, reason?: string): Promise<void> {
    // 1. Validate transaction exists
    // 2. Update status to HOLD
    // 3. Store hold reason & timestamp
    // 4. Emit event
  }
  
  async recallTransaction(transactionId: string): Promise<Transaction> {
    // 1. Find held transaction
    // 2. Validate not expired
    // 3. Resume from hold
    // 4. Emit event
  }
  
  async completeTransaction(transactionId: string, payments: Payment[]): Promise<Transaction> {
    // 1. Validate transaction
    // 2. Validate payments total >= transaction total
    // 3. Begin database transaction
    // 4. Record payments
    // 5. Update stock (deduction)
    // 6. Update customer loyalty points
    // 7. Mark transaction as COMPLETED
    // 8. Generate receipt
    // 9. Commit database transaction
    // 10. Emit events
    // 11. Return transaction
  }
  
  async voidTransaction(transactionId: string, reason?: string): Promise<void> {
    // 1. Validate transaction
    // 2. Check if can be voided
    // 3. Begin database transaction
    // 4. Reverse stock movements
    // 5. Reverse payment records
    // 6. Mark transaction as VOID
    // 7. Store void reason
    // 8. Commit database transaction
    // 9. Emit event
  }
  
  async refundTransaction(
    transactionId: string,
    refundAmount: number,
    reason?: string
  ): Promise<RefundResult> {
    // 1. Validate transaction
    // 2. Check refund amount <= paid amount
    // 3. Begin database transaction
    // 4. Reverse partial stock
    // 5. Record refund
    // 6. Commit database transaction
    // 7. Emit event
  }
}
```

### Transaction States

```
┌─────────┐
│  OPEN   │  (Being edited)
└────┬────┘
     │
     ├─→ HOLD ──┐  (Paused)
     │          │
     │          └─→ OPEN (recalled)
     │
     ├─→ COMPLETED ──┐  (Paid)
     │               │
     │               └─→ REFUNDED (refund issued)
     │
     └─→ VOID ──→ (Cancelled)
```

---

## Payment Engine

### Payment Processing

```typescript
// src/features/pos/services/payment.service.ts

class PaymentEngine {
  processPayment(
    transactionId: string,
    payments: PaymentMethod[]
  ): PaymentResult {
    // 1. Validate payments
    const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
    const transaction = this.getTransaction(transactionId);
    
    if (totalPaid < transaction.total) {
      throw new Error('Insufficient payment');
    }
    
    // 2. Calculate change
    const change = totalPaid - transaction.total;
    
    // 3. Process each payment method
    const paymentRecords = payments.map(p => ({
      id: generateId(),
      method: p.type,
      amount: p.amount,
      status: 'PAID',
      processedAt: new Date(),
    }));
    
    // 4. Return payment result
    return {
      paymentRecords,
      totalPaid,
      change,
      status: 'PAID',
    };
  }
  
  splitPayment(
    portions: PaymentPortion[]
  ): SplitPaymentResult {
    // Each portion becomes a separate receipt/transaction
    return portions.map(p => ({
      customerId: p.customerId,
      items: p.items,
      amount: this.calculatePortionTotal(p.items),
      payments: [p.payment],
    }));
  }
  
  calculateChange(paidAmount: number, totalAmount: number): number {
    return Math.max(0, paidAmount - totalAmount);
  }
}
```

---

## Discount & Tax Engine

### Discount Calculation

```typescript
// src/features/pos/services/discount.service.ts

class DiscountEngine {
  calculateDiscount(
    discountType: string,
    discountValue: number,
    amount: number
  ): number {
    switch (discountType) {
      case 'PERCENTAGE':
        return (amount * discountValue) / 100;
      
      case 'FIXED':
        return Math.min(discountValue, amount);
      
      case 'TIERED':
        // Tiered discount based on amount
        return this.calculateTieredDiscount(amount, discountValue);
      
      default:
        return 0;
    }
  }
  
  applyMemberDiscount(
    amount: number,
    customerId: string
  ): number {
    const customer = this.getCustomer(customerId);
    const membershipTier = this.getMembershipTier(customer.tier);
    return (amount * membershipTier.discountPercentage) / 100;
  }
  
  calculateLoyaltyPoints(
    amount: number,
    customer: Customer
  ): number {
    const basePoints = Math.floor(amount / 1000); // 1 point per 1000
    const tierMultiplier = this.getMembershipTier(customer.tier).pointsMultiplier;
    return Math.floor(basePoints * tierMultiplier);
  }
  
  redeemLoyaltyPoints(
    points: number,
    pointValue: number = 100
  ): number {
    return points * pointValue;
  }
}
```

### Tax Calculation

```typescript
// src/features/pos/services/tax.service.ts

class TaxEngine {
  calculateTax(amount: number, taxRate: number, isInclusive: boolean = false): number {
    if (isInclusive) {
      return amount - (amount / (1 + taxRate));
    } else {
      return amount * taxRate;
    }
  }
  
  calculateMultipleTaxes(amount: number, taxes: Tax[]): number {
    return taxes.reduce((total, tax) => {
      return total + this.calculateTax(amount, tax.rate / 100, false);
    }, 0);
  }
}
```

---

## Offline Sync Architecture

### Sync Queue Storage

```typescript
// Local storage structure
{
  pos_sync_queue: [
    {
      id: "txn-123",
      transactionData: { ...transaction },
      status: "pending",
      enqueuedAt: "2026-05-28T10:00:00Z",
      attempts: 0,
      lastError: null
    }
  ],
  
  pos_local_cache: {
    products: [ ...cached products ],
    stock: { productId: quantity, ... },
    customers: [ ...cached customers ]
  }
}
```

### Sync Process

```
Offline Mode Detected
    ↓
Queue Transaction
├─ Save to localStorage
├─ Update Zustand store
├─ Show "Offline Mode" indicator
└─ Continue UI operations
    
    ↓
    
Online Mode Detected
    ↓
Start Sync Process
├─ Load queue from localStorage
├─ Batch transactions
├─ Send to /api/transactions/sync endpoint
├─ Process on backend:
│  ├─ Validate each transaction
│  ├─ Check stock availability (with concurrency)
│  ├─ Check permissions
│  ├─ Persist to database
│  └─ Return results
├─ Handle conflicts:
│  ├─ If stock insufficient: Mark as pending
│  ├─ If permission denied: Mark as failed
│  └─ If other error: Retry with backoff
├─ Clear successfully synced items
├─ Persist failed items back to queue
└─ Update UI with sync status
    
    ↓
    
Sync Complete
├─ Update local cache
├─ Show notification
└─ Ready for next transaction
```

---

## Receipt & Printing

### Receipt Templates

```typescript
// Thermal Receipt (80mm, 58mm)
┌──────────────────────────┐
│       STORE HEADER       │
│     Outlet: POS Unit 1   │
│     Date: 2026-05-28     │
├──────────────────────────┤
│ CODE  DESC   QTY  PRICE  │
│ ─────────────────────────│
│ 001  Product Rp 100K × 1 │
│      Discount (10%)     │
│      Tax (10%)          │
├──────────────────────────┤
│ Subtotal:    Rp 100,000 │
│ Tax:         Rp 10,000  │
│ Discount:   -Rp 10,000  │
│ ─────────────────────────│
│ TOTAL:       Rp 100,000 │
├──────────────────────────┤
│ Payment Method: CASH     │
│ Amount:       Rp 100,000 │
│ Change:       Rp 0      │
├──────────────────────────┤
│ Cashier: John Doe        │
│ TXN#: 20260528-000001    │
│ Time: 10:30 AM           │
│ Thank you for shopping!  │
└──────────────────────────┘
```

### Printing Implementation

```typescript
// Thermal Printer (ESC/POS commands)
class ThermalPrinter {
  print(transaction: Transaction, width: 80 | 58): void {
    const receipt = this.generateReceipt(transaction, width);
    const commands = this.toESCPOS(receipt);
    this.sendToPrinter(commands);
  }
  
  private toESCPOS(receipt: string): Uint8Array {
    // Convert to ESC/POS commands
    // Handle:
    // - Text alignment (left, center, right)
    // - Bold, underline
    // - QR code generation
    // - Image printing
    // - Paper cutting
  }
  
  private sendToPrinter(commands: Uint8Array): void {
    // USB: Use WebUSB API
    // Network: Use HTTP POST
    // Browser print: Use window.print()
  }
}
```

---

## Real-time Optimization

### Performance Strategies

1. **Memoization**: useCallback, useMemo for expensive calculations
2. **Batching**: Debounce rapid updates
3. **Virtual Scrolling**: Large product lists
4. **Code Splitting**: Lazy load features
5. **Caching**: Product/customer data caching
6. **Indexing**: Fast searches with indexes

### Cart Calculation Optimization

```typescript
// Optimized calculation with batching
const recalculateTotals = useMemo(() => debounce(() => {
  const { items, appliedDiscounts } = get();
  
  // Single pass calculation
  let subtotal = 0;
  let taxAmount = 0;
  
  for (const item of items) {
    subtotal += item.subtotal;
    taxAmount += item.tax;
  }
  
  const discountAmount = appliedDiscounts.reduce((sum, d) => {
    return sum + (d.type === 'PERCENTAGE'
      ? (subtotal * d.value) / 100
      : d.value);
  }, 0);
  
  const total = subtotal + taxAmount - discountAmount;
  
  set({ subtotal, taxAmount, discountAmount, total });
}, 100), []);
```

---

## Implementation Checklist

### Phase 1: Foundation Services (Week 1)
- [ ] Create POS service layer
- [ ] Create payment service
- [ ] Create discount service
- [ ] Create tax service
- [ ] Create receipt service

### Phase 2: Zustand Stores (Week 2)
- [ ] Create POS store
- [ ] Create cart store
- [ ] Create sync store
- [ ] Create UI store
- [ ] Store persistence middleware

### Phase 3: Custom Hooks (Week 2-3)
- [ ] useCartCalculation
- [ ] usePaymentProcessing
- [ ] useBarcodeScan
- [ ] useKeyboardShortcuts
- [ ] useOfflineSync
- [ ] useOptimisticUpdate

### Phase 4: POS UI Components (Week 3-4)
- [ ] CartSummary component
- [ ] CartItems component
- [ ] PaymentModal component
- [ ] DiscountModal component
- [ ] BarcodeInput component
- [ ] ProductPicker component
- [ ] ReceiptPreview component
- [ ] KeyboardShortcuts UI

### Phase 5: Advanced Features (Week 5+)
- [ ] Offline sync implementation
- [ ] Real-time WebSocket integration
- [ ] Barcode scanner support
- [ ] Thermal printer support
- [ ] Cashier shift management
- [ ] Customer lookup & membership

### Phase 6: Testing & Optimization (Week 6+)
- [ ] Unit tests for services
- [ ] Hook tests
- [ ] Integration tests
- [ ] Performance optimization
- [ ] E2E tests

---

## Summary

The POS cashier engine requires:

✅ **High Performance**: Optimized calculations, memoization, debouncing  
✅ **Offline Support**: Local sync queue, optimistic updates  
✅ **Real-time Updates**: WebSocket events, concurrent transaction handling  
✅ **Reliability**: Transaction rollback, error recovery, audit trails  
✅ **Scalability**: Modular services, reusable hooks, clean architecture  
✅ **User Experience**: Keyboard shortcuts, barcode scanning, instant feedback  

This architecture provides a solid foundation for building a production-ready POS system comparable to Accurate POS.

