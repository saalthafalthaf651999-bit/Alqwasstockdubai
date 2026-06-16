/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useERP } from '../context/ERPContext';
import { PurchaseItem, Supplier, Product } from '../types';
import { Plus, Trash2, Search, HelpCircle, ShieldAlert, Check, X, FileText, ArrowRight } from 'lucide-react';

export const PurchaseModule: React.FC = () => {
  const { 
    purchases, 
    addPurchase, 
    updatePurchase,
    deletePurchase, 
    suppliers, 
    addSupplier,
    products, 
    checkIMEIUnique, 
    branches, 
    currentUser,
    addProduct,
    updateProduct
  } = useERP();

  const [searchTerm, setSearchTerm] = useState('');

  // Quick Product Creator Flow State
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [newProductName, setNewProductName] = useState('');
  const [newProductBrand, setNewProductBrand] = useState<any>('Apple');
  const [newProductCategory, setNewProductCategory] = useState<any>('Flagship');
  const [newProductRamRom, setNewProductRamRom] = useState('8GB/256GB');
  const [newProductColor, setNewProductColor] = useState('Black');
  const [newProductPurchasePrice, setNewProductPurchasePrice] = useState<number>(0);
  const [newProductSellingPrice, setNewProductSellingPrice] = useState<number>(0);
  const [newProductMinStock, setNewProductMinStock] = useState<number>(2);

  // Purchase Creator Flow Toggle
  const [isCreating, setIsCreating] = useState(false);
  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [selectedBranchId, setSelectedBranchId] = useState('b1');
  const [purchaseItems, setPurchaseItems] = useState<Omit<PurchaseItem, 'productName'>[]>([]);
  const [dueAmount, setDueAmount] = useState<number>(0);

  // Supplier & Model suggestion searching states
  const [supplierSearch, setSupplierSearch] = useState('');
  const [showSupplierSuggestions, setShowSupplierSuggestions] = useState(false);
  const [rowSearchQueries, setRowSearchQueries] = useState<Record<number, string>>({});
  const [activeRowSuggestions, setActiveRowSuggestions] = useState<number | null>(null);

  // Pay Outstanding Dues State
  const [payingPurchase, setPayingPurchase] = useState<any>(null);
  const [payAmount, setPayAmount] = useState<number>(0);

  // View & Edit Purchase states
  const [viewingPurchase, setViewingPurchase] = useState<any | null>(null);
  const [editingPurchase, setEditingPurchase] = useState<any | null>(null);

  // Editing form variables
  const [editSupplierId, setEditSupplierId] = useState('');
  const [editBranchId, setEditBranchId] = useState('');
  const [editItems, setEditItems] = useState<PurchaseItem[]>([]);
  const [editPaidAmount, setEditPaidAmount] = useState<number>(0);
  const [editNotes, setEditNotes] = useState('');

  const startEditPurchase = (p: any) => {
    setEditingPurchase(p);
    setEditSupplierId(p.supplierId);
    setEditBranchId(p.branchId || 'b1');
    setEditItems(p.items.map((i: any) => ({ ...i }))); // Cloon list
    setEditPaidAmount(p.totalAmount - p.dueAmount);
    setEditNotes(p.notes || '');
  };

  const handleSaveEditPurchase = () => {
    if (!editingPurchase) return;
    const updatedTotal = editItems.reduce((sum, item) => sum + item.purchaseRate, 0);
    const updatedDue = Math.max(0, updatedTotal - editPaidAmount);

    updatePurchase(editingPurchase.id, {
      supplierId: editSupplierId,
      branchId: editBranchId,
      items: editItems,
      totalAmount: updatedTotal,
      dueAmount: updatedDue,
      notes: editNotes || undefined
    });

    setEditingPurchase(null);
  };

  // Quick Supplier Creator Form
  const [isAddingSupplier, setIsAddingSupplier] = useState(false);
  const [newSupplierName, setNewSupplierName] = useState('');
  const [newSupplierPhone, setNewSupplierPhone] = useState('');
  const [newSupplierVat, setNewSupplierVat] = useState('');
  const [newSupplierAddress, setNewSupplierAddress] = useState('');

  // Search purchases list
  const filteredPurchases = useMemo(() => {
    return purchases.filter(p => {
      const sup = suppliers.find(s => s.id === p.supplierId);
      const searchStr = `${p.invoiceNo} ${sup?.name || ''}`.toLowerCase();
      return searchStr.includes(searchTerm.toLowerCase());
    });
  }, [purchases, suppliers, searchTerm]);

  // Grand Total calculation
  const totalAmount = useMemo(() => {
    return purchaseItems.reduce((sum, item) => sum + item.purchaseRate, 0);
  }, [purchaseItems]);

  const handleAddSupplierShortcut = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSupplierName || !newSupplierPhone) return;
    addSupplier({
      name: newSupplierName,
      phone: newSupplierPhone,
      vatNo: newSupplierVat || undefined,
      address: newSupplierAddress || undefined,
    });
    // Reset and select newly created supplier if matching list
    setNewSupplierName('');
    setNewSupplierPhone('');
    setNewSupplierVat('');
    setNewSupplierAddress('');
    setIsAddingSupplier(false);
  };

  const handleAddRow = () => {
    setPurchaseItems(prev => [
      ...prev,
      { productId: products[0]?.id || '', imei: '', purchaseRate: 0, sellingRate: 0 }
    ]);
  };

  const handleRemoveRow = (idx: number) => {
    setPurchaseItems(prev => prev.filter((_, i) => i !== idx));
  };

  const handleRowChange = (idx: number, field: string, val: any) => {
    setPurchaseItems(prev => prev.map((item, i) => {
      if (idx !== i) return item;
      
      const updated = { ...item, [field]: val };
      
      // Auto populate rate from product template defaults if product changed
      if (field === 'productId') {
        const prod = products.find(p => p.id === val);
        if (prod) {
          updated.purchaseRate = prod.purchasePrice;
          updated.sellingRate = prod.sellingPrice;
        }
      }

      // Propagate line-item customized purchase or selling rates back to master configurations in real-time
      if (item.productId) {
        if (field === 'purchaseRate') {
          updateProduct(item.productId, { purchasePrice: val });
        } else if (field === 'sellingRate') {
          updateProduct(item.productId, { sellingPrice: val });
        }
      }

      return updated;
    }));
  };

  const handleQuickAddProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProductName.trim() || !newProductRamRom.trim() || !newProductColor.trim() || newProductPurchasePrice <= 0 || newProductSellingPrice <= 0) {
      alert('Kindly configure complete, non-zero values.');
      return;
    }
    const added = addProduct({
      name: newProductName.trim(),
      brand: newProductBrand,
      category: newProductCategory,
      ramRom: newProductRamRom.trim(),
      color: newProductColor.trim(),
      purchasePrice: newProductPurchasePrice,
      sellingPrice: newProductSellingPrice,
      minStock: newProductMinStock,
    });
    setNewProductName('');
    setNewProductRamRom('8GB/256GB');
    setNewProductColor('Black');
    setNewProductPurchasePrice(0);
    setNewProductSellingPrice(0);
    setNewProductMinStock(2);
    setIsAddingProduct(false);
    alert(`SKU Auto-Added: ${added.brand} ${added.name} is now synchronized into product catalog and purchaseSuggestions.`);
  };

  // Check if there are any duplicate IMEIs in this purchase or in the system database
  const imeiValidationErrors = useMemo(() => {
    const errors: Record<number, string> = {};
    const seenInForm: Set<string> = new Set();

    purchaseItems.forEach((item, idx) => {
      const imei = item.imei.trim();
      if (!imei) return;

      // 1. Minimum IMEI digits standard
      if (imei.length < 14 || imei.length > 16) {
        errors[idx] = 'IMEI length error (standard 15 digits)';
        return;
      }

      // 2. Form duplicate check
      if (seenInForm.has(imei.toLowerCase())) {
        errors[idx] = 'Duplicate IMEI detected on this invoice form';
        return;
      }
      seenInForm.add(imei.toLowerCase());

      // 3. Database lookup duplicate check
      const isDbUnique = checkIMEIUnique(imei);
      if (!isDbUnique) {
        errors[idx] = 'IMEI already exists — duplicate IMEI not allowed.';
      }
    });

    return errors;
  }, [purchaseItems, checkIMEIUnique]);

  const hasErrors = Object.keys(imeiValidationErrors).length > 0;

  const handleSavePurchase = () => {
    if (!selectedSupplierId) {
      alert('Must designate supply distributor.');
      return;
    }
    if (purchaseItems.length === 0) {
      alert('Add at least one device SKU to log.');
      return;
    }
    if (hasErrors) {
      alert('Security violation: Contains duplicate or invalid IMEI records. Correct Neon Red fields.');
      return;
    }

    // Check custom blank check
    const isBlanks = purchaseItems.some(i => !i.imei.trim() || i.purchaseRate <= 0);
    if (isBlanks) {
      alert('Purchase items must possess valid rates and distinct keys.');
      return;
    }

    addPurchase({
      supplierId: selectedSupplierId,
      branchId: selectedBranchId,
      items: purchaseItems,
      totalAmount,
      dueAmount: Math.min(totalAmount, dueAmount),
    });

    // Reset Form
    setPurchaseItems([]);
    setSelectedSupplierId('');
    setSupplierSearch('');
    setRowSearchQueries({});
    setDueAmount(0);
    setIsCreating(false);
  };

  const handleDeletePurchase = (id: string, code: string) => {
    if (currentUser?.role === 'Staff') {
      alert('Invalid Permissions: Operations limited to CEO Admin level.');
      return;
    }
    if (window.confirm(`Are you sure you want to void purchase invoice ${code}? Associated IMEI stocked items will be immediately evacuated.`)) {
      deletePurchase(id);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header and Add button */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800/60 pb-5">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tight uppercase">STOCK INWARD LEDGER</h2>
          <p className="text-xs text-slate-400 font-medium">Verify incoming goods & trace supplying invoices</p>
        </div>

        {!isCreating && (
          <button
            onClick={() => {
              setIsCreating(true);
              handleAddRow(); // starts with 1 item row
            }}
            className="flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl transition shadow-[0_0_15px_rgba(239,68,68,0.25)] cursor-pointer text-xs uppercase"
          >
            <Plus size={14} />
            <span>Create purchase docket</span>
          </button>
        )}
      </div>

      {isCreating ? (
        /* Create Purchase Form View */
        <div className="space-y-6 animate-fadeIn">
          <div className="bg-slate-900/60 max-w-5xl mx-auto rounded-2xl border border-slate-800/80 p-5 md:p-8 space-y-6">
            
            {/* Form Top Section: Supplier / Branch */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Supplier Selector */}
              <div className="space-y-1.5 relative">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-400 uppercase block">Supplier Distributor</label>
                  <button
                    onClick={() => setIsAddingSupplier(true)}
                    className="text-[10px] text-red-400 hover:text-red-300 transition-colors font-bold uppercase cursor-pointer"
                  >
                    + Add New Supplier
                  </button>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="Type Supplier/Distributor..."
                    value={supplierSearch}
                    onFocus={() => setShowSupplierSuggestions(true)}
                    onBlur={() => {
                      setTimeout(() => setShowSupplierSuggestions(false), 250);
                    }}
                    onChange={(e) => {
                      setSupplierSearch(e.target.value);
                      const matched = suppliers.find(s => s.name.toLowerCase() === e.target.value.toLowerCase());
                      if (matched) {
                        setSelectedSupplierId(matched.id);
                      } else {
                        setSelectedSupplierId('');
                      }
                    }}
                    className="w-full bg-slate-950/80 border border-slate-800 text-sm focus:border-red-500/50 rounded-xl py-2 px-3 text-slate-200 focus:outline-none placeholder-slate-700"
                  />
                  {showSupplierSuggestions && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 bg-slate-950 border border-slate-850 rounded-xl z-50 overflow-hidden shadow-2xl max-h-48 overflow-y-auto divide-y divide-slate-850/40">
                      {suppliers.filter(s => s.name.toLowerCase().includes(supplierSearch.toLowerCase())).length === 0 ? (
                        <div className="px-4 py-2 text-xs text-slate-500 italic">No existing supplier. Click Add New profile to register.</div>
                      ) : (
                        suppliers.filter(s => s.name.toLowerCase().includes(supplierSearch.toLowerCase())).map(s => (
                          <div
                            key={s.id}
                            onMouseDown={() => {
                              setSelectedSupplierId(s.id);
                              setSupplierSearch(s.name);
                            }}
                            className="px-4 py-2.5 hover:bg-neutral-800/80 select-none cursor-pointer text-xs text-slate-300 flex justify-between items-center font-medium font-sans"
                          >
                            <div className="text-left">
                              <span className="font-extrabold text-[#ef4444] block">{s.name}</span>
                              <span className="text-[10px] text-slate-500">TRN No: {s.vatNo || 'Not Registered'}</span>
                            </div>
                            {s.pendingDues > 0 && (
                              <span className="bg-amber-500/10 border border-amber-500/35 text-amber-400 font-mono text-[9px] font-black px-1.5 py-0.5 rounded">
                                Owes: {s.pendingDues.toLocaleString()} AED
                              </span>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Destination Branch */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400 uppercase block">Inward Destination Branch</label>
                <select
                  value={selectedBranchId}
                  onChange={(e) => setSelectedBranchId(e.target.value)}
                  className="w-full bg-slate-950/80 border border-slate-800 text-sm focus:border-red-500/50 rounded-xl py-2 px-3 text-slate-200 focus:outline-none"
                >
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              {/* Supplier Due Tracking */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400 uppercase block font-sans tracking-wide">Supplier Settlement Terms</label>
                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-1 flex flex-col justify-center">
                    <span className="text-[8px] text-slate-500 block uppercase font-bold">Total Bill</span>
                    <span className="text-xs font-black text-white font-mono">{totalAmount.toLocaleString()} AED</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[8px] font-bold text-slate-500 uppercase block">Amount Paid Today</span>
                    <input
                      type="number"
                      min="0"
                      max={totalAmount}
                      placeholder="e.g. 5000"
                      onChange={(e) => {
                        const paid = parseFloat(e.target.value) || 0;
                        setDueAmount(Math.max(0, totalAmount - paid));
                      }}
                      className="w-full bg-slate-950 border border-slate-800 text-xs text-white rounded-xl py-1 px-2 focus:outline-none focus:border-emerald-500/50 text-center font-mono placeholder-slate-700"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[8px] font-bold text-red-400 uppercase block">Outstanding Dues</span>
                    <input
                      type="number"
                      min="0"
                      max={totalAmount}
                      placeholder="Outstanding"
                      value={dueAmount === 0 && totalAmount > 0 ? '0' : (dueAmount || '')}
                      onChange={(e) => setDueAmount(Math.min(totalAmount, parseFloat(e.target.value) || 0))}
                      className="w-full bg-slate-950 border border-slate-800 text-xs text-red-400 font-bold rounded-xl py-1 px-2 focus:outline-none focus:border-yellow-500/50 text-center font-mono placeholder-slate-700"
                    />
                  </div>
                </div>
              </div>

            </div>

            {(() => {
              const selectedSup = suppliers.find(s => s.id === selectedSupplierId);
              if (selectedSup && selectedSup.pendingDues > 0) {
                return (
                  <div className="bg-amber-600/10 border border-amber-500/15 p-4 rounded-xl flex items-center gap-3 text-xs text-amber-350 animate-fadeIn font-sans">
                    <span className="h-2 w-2 rounded-full bg-amber-500 shrink-0 inline-block animate-pulse"></span>
                    <span>
                      ⚠️ <strong>Supplier Outstanding Alert:</strong> This distributor (<strong>{selectedSup.name}</strong>) has pre-existing unpaid outstanding dues of <strong className="text-amber-400 font-mono text-[13px]">{selectedSup.pendingDues.toLocaleString()} AED</strong>.
                    </span>
                  </div>
                );
              }
              return null;
            })()}

            {/* Form Middle Section: Multi Products Table */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center justify-between">
                <span>DOCKET GADGET LIST (أصناف الفاتورة)</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddingProduct(true)}
                    className="text-[10px] bg-red-600/10 hover:bg-red-650/30 text-red-400 border border-red-500/15 px-2.5 py-1 rounded transition-colors"
                  >
                    + Create New Model
                  </button>
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 hover:border-slate-600 px-2.5 py-1 rounded"
                  >
                    + Add line item row
                  </button>
                </div>
              </h3>

              <div className="overflow-x-auto rounded-xl border border-slate-800/80 bg-slate-950/20">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead>
                    <tr className="bg-slate-900/60 border-b border-slate-800 text-slate-400 text-[10px] font-bold uppercase">
                      <th className="p-3">Select Model Configuration</th>
                      <th className="p-3">Device unique IMEI Number</th>
                      <th className="p-3 w-32">Buying Rate (AED)</th>
                      <th className="p-3 w-32">Default Sale Rate</th>
                      <th className="p-3 w-12 text-center">X</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {purchaseItems.map((item, idx) => {
                      const hasErr = imeiValidationErrors[idx];

                      return (
                         <tr key={idx} className={`hover:bg-slate-900/10 ${hasErr ? 'bg-red-500/5' : ''}`}>
                           {/* Product selection */}
                           <td className="p-3 relative">
                             {(() => {
                               const selectedProd = products.find(p => p.id === item.productId);
                               const currentInputText = rowSearchQueries[idx] !== undefined 
                                 ? rowSearchQueries[idx] 
                                 : (selectedProd ? `${selectedProd.brand} ${selectedProd.name} (${selectedProd.ramRom})` : '');
                                 
                               const suggestions = products.filter(p => {
                                 const searchableName = `${p.brand} ${p.name} ${p.ramRom} ${p.color}`.toLowerCase();
                                 return searchableName.includes(currentInputText.toLowerCase());
                               });

                               return (
                                 <div className="relative">
                                   <input
                                     type="text"
                                     required
                                     placeholder="Type model name (e.g. S24, Pro Max)..."
                                     value={currentInputText}
                                     onFocus={() => setActiveRowSuggestions(idx)}
                                     onBlur={() => {
                                       setTimeout(() => {
                                         if (activeRowSuggestions === idx) {
                                           setActiveRowSuggestions(null);
                                         }
                                       }, 250);
                                     }}
                                     onChange={(e) => {
                                       const text = e.target.value;
                                       setRowSearchQueries(prev => ({ ...prev, [idx]: text }));
                                       const exactMatch = products.find(p => `${p.brand} ${p.name} (${p.ramRom})`.toLowerCase() === text.toLowerCase());
                                       if (exactMatch) {
                                         handleRowChange(idx, 'productId', exactMatch.id);
                                       }
                                     }}
                                     className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs focus:outline-none focus:border-red-500/40 text-slate-150"
                                   />
                                   {activeRowSuggestions === idx && currentInputText.length > 0 && suggestions.length > 0 && (
                                     <div className="absolute left-0 right-0 top-full mt-1 bg-slate-900 border border-slate-800 rounded-xl z-50 shadow-2xl max-h-48 overflow-y-auto divide-y divide-slate-800/60">
                                       {suggestions.map(p => (
                                         <div
                                           key={p.id}
                                           onMouseDown={() => {
                                             handleRowChange(idx, 'productId', p.id);
                                             setRowSearchQueries(prev => ({
                                               ...prev,
                                               [idx]: `${p.brand} ${p.name} (${p.ramRom})`
                                             }));
                                             setActiveRowSuggestions(null);
                                           }}
                                           className="px-3 py-2.5 hover:bg-neutral-800/80 select-none cursor-pointer text-left text-xs text-slate-300 font-sans"
                                         >
                                           <span className="font-extrabold text-white block">{p.brand} {p.name}</span>
                                           <span className="text-[10px] text-slate-500 block">Spec: {p.ramRom} | Color: {p.color}</span>
                                         </div>
                                       ))}
                                     </div>
                                   )}
                                 </div>
                               );
                             })()}
                           </td>

                          {/* IMEI field */}
                          <td className="p-3 relative">
                            <input
                              type="text"
                              maxLength={16}
                              placeholder="Type IMEI (15 digit code)"
                              value={item.imei}
                              onChange={(e) => handleRowChange(idx, 'imei', e.target.value.replace(/\D/g, ''))} // numeric only
                              className={`w-full bg-slate-950 border rounded-lg py-1.5 px-3 text-xs font-mono tracking-wider focus:outline-none ${
                                hasErr 
                                  ? 'border-red-500 text-red-500 shadow-[0_0_10px_rgba(239,68,68,0.2)] animate-pulse' 
                                  : 'border-slate-800 focus:border-red-500/40'
                              }`}
                            />
                            {hasErr && (
                              <p className="absolute bottom-[-15px] left-3 transform translate-y-2 text-[9px] font-bold text-red-400 flex items-center gap-1">
                                <ShieldAlert size={10} className="text-red-500" />
                                <span>{hasErr}</span>
                              </p>
                            )}
                          </td>

                          {/* Purchase price */}
                          <td className="p-3">
                            <input
                              type="number"
                              min="0"
                              value={item.purchaseRate || ''}
                              onChange={(e) => handleRowChange(idx, 'purchaseRate', parseFloat(e.target.value) || 0)}
                              className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-2 text-xs text-white"
                            />
                          </td>

                          {/* Store price */}
                          <td className="p-3">
                            <input
                              type="number"
                              min="0"
                              value={item.sellingRate || ''}
                              onChange={(e) => handleRowChange(idx, 'sellingRate', parseFloat(e.target.value) || 0)}
                              className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-2 text-xs text-white"
                            />
                          </td>

                          {/* Delete row */}
                          <td className="p-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveRow(idx)}
                              className="text-slate-500 hover:text-red-500 transition"
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Back & Save Button row */}
            <div className="flex justify-between items-center gap-4 pt-6 mt-4 border-t border-slate-800/80">
              <button
                type="button"
                onClick={() => {
                  setPurchaseItems([]);
                  setSupplierSearch('');
                  setRowSearchQueries({});
                  setIsCreating(false);
                }}
                className="px-4 py-2 border border-slate-800 text-slate-400 hover:text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Back to Docket Ledger
              </button>

              <button
                type="button"
                disabled={hasErrors || purchaseItems.length === 0}
                onClick={handleSavePurchase}
                className={`flex items-center gap-1 px-5 py-2.5 rounded-xl font-bold transition shadow-lg text-xs uppercase cursor-pointer ${
                  hasErrors || purchaseItems.length === 0
                    ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                    : 'bg-red-600 hover:bg-red-500 text-white shadow-[0_0_15px_rgba(239,68,68,0.25)]'
                }`}
              >
                <span>Commit inward docket</span>
                <ArrowRight size={13} />
              </button>
            </div>

          </div>
        </div>
      ) : (
        /* Purchase Invoice Lists */
        <div className="space-y-4">
          
          {/* Lookup Input filter */}
          <div className="md:col-span-6 relative bg-slate-900/40 p-3 rounded-2xl border border-slate-800">
            <span className="absolute inset-y-0 left-3 pl-3.5 flex items-center text-slate-500 pointer-events-none">
              <Search size={16} />
            </span>
            <input
              type="text"
              placeholder="Search incoming purchases by Invoice Code, Supplying entity..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-950/80 border border-slate-800 text-sm focus:border-red-500/50 rounded-xl py-2 pl-12 pr-4 text-white placeholder-slate-600 focus:outline-none"
            />
          </div>

          {/* purchases list layout table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/20 animate-fadeIn">
            <table className="w-full text-left text-xs text-slate-300">
              <thead>
                <tr className="bg-slate-900 border-b border-slate-800 text-slate-400 text-[10px] font-bold uppercase select-none">
                  <th className="p-3">Ref Invoice No</th>
                  <th className="p-3">Replenishment Date</th>
                  <th className="p-3">Supplying Distributor</th>
                  <th className="p-3 text-center">No Items</th>
                  <th className="p-3 text-right">Sum Value (AED)</th>
                  <th className="p-3 text-right">Paid Amount</th>
                  <th className="p-3 text-right">Outstanding Bal</th>
                  <th className="p-3 text-center">Pay Installment</th>
                  <th className="p-3 text-center">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {filteredPurchases.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-slate-500 font-bold">No registered inward dockets matching.</td>
                  </tr>
                ) : (
                  filteredPurchases.map((p) => {
                    const supName = suppliers.find(s => s.id === p.supplierId)?.name || 'Bulk Distributor';
                    const paidAmount = p.totalAmount - p.dueAmount;
                    return (
                      <tr key={p.id} className="hover:bg-slate-900/10 transition-colors">
                        <td className="p-3 select-all font-mono font-bold text-white tracking-wider">{p.invoiceNo}</td>
                        <td className="p-3">{p.date.split('T')[0]}</td>
                        <td className="p-3 text-slate-100 font-semibold">{supName}</td>
                        <td className="p-3 text-center font-bold text-slate-400">{p.items.length} units</td>
                        <td className="p-3 text-right font-black text-white">{p.totalAmount.toLocaleString()} AED</td>
                        <td className="p-3 text-right font-semibold text-emerald-400">{paidAmount.toLocaleString()} AED</td>
                        <td className="p-3 text-right font-mono font-bold animate-fadeIn">
                          {p.dueAmount > 0 ? (
                            <span className="text-yellow-500 bg-yellow-550/10 border border-yellow-500/20 px-2.5 py-0.5 rounded text-[11px]">
                              {p.dueAmount.toLocaleString()} AED
                            </span>
                          ) : (
                            <span className="text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded border border-emerald-500/20 text-[11px]">Settled</span>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          {p.dueAmount > 0 ? (
                            <button
                              onClick={() => {
                                setPayingPurchase(p);
                                setPayAmount(p.dueAmount);
                              }}
                              className="px-3 py-1 text-[10.5px] bg-red-600 hover:bg-red-500 text-white font-extrabold rounded-lg transition-all shadow-[0_0_10px_rgba(239,68,68,0.15)] cursor-pointer hover:scale-105 active:scale-95 whitespace-nowrap"
                            >
                              Pay Dues (تسديد)
                            </button>
                          ) : (
                            <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/5 border border-emerald-500/10 py-1 px-2.5 rounded-lg select-none">
                              Completed ✓
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setViewingPurchase(p)}
                              className="px-2 py-1 text-[10.5px] bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-lg transition"
                            >
                              View
                            </button>
                            <button
                              onClick={() => startEditPurchase(p)}
                              className="px-2 py-1 text-[10.5px] bg-[#182235] hover:bg-blue-900/40 border border-blue-500/20 text-blue-400 font-bold rounded-lg transition"
                            >
                              Edit
                            </button>
                            {currentUser?.role === 'Admin' && (
                              <button
                                onClick={() => handleDeletePurchase(p.id, p.invoiceNo)}
                                className="px-2 py-1 text-[10.5px] bg-red-650/5 hover:bg-red-500/10 border border-red-500/20 text-red-400 font-bold rounded-lg transition"
                              >
                                Void
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

        </div>
      )}

      {/* QUICK SUPPLIER CREATOR MODAL PORTAL */}
      {isAddingSupplier && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-slate-900 border border-slate-800 max-w-sm w-full p-6 rounded-2xl relative">
            <button
              onClick={() => setIsAddingSupplier(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition cursor-pointer"
            >
              <X size={18} />
            </button>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 border-b border-slate-800 pb-2">Add New Supplier Profile</h3>
            
            <form onSubmit={handleAddSupplierShortcut} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Distributor Name</label>
                <input
                  type="text"
                  required
                  value={newSupplierName}
                  onChange={(e) => setNewSupplierName(e.target.value)}
                  placeholder="e.g. Al-Futtaim Tech UAE"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-1.5 px-3 text-xs text-white focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Phone Number</label>
                <input
                  type="text"
                  required
                  value={newSupplierPhone}
                  onChange={(e) => setNewSupplierPhone(e.target.value)}
                  placeholder="+971 XX XXX XXXX"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-1.5 px-3 text-xs text-white focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">VAT/GST TRN Code (Optional)</label>
                <input
                  type="text"
                  value={newSupplierVat}
                  onChange={(e) => setNewSupplierVat(e.target.value)}
                  placeholder="15-digit Tax Account"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-1.5 px-3 text-xs text-white focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Address Location (Optional)</label>
                <input
                  type="text"
                  value={newSupplierAddress}
                  onChange={(e) => setNewSupplierAddress(e.target.value)}
                  placeholder="e.g. Abu Dhabi Mall Area"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-1.5 px-3 text-xs text-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddingSupplier(false)}
                  className="px-3 py-1.5 border border-slate-800 text-slate-400 text-[11px] rounded transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold rounded"
                >
                  Save Supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PAY OUTSTANDING DUES MODAL DIALOG */}
      {payingPurchase && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-slate-900 border border-slate-800 max-w-sm w-full p-6 rounded-2xl relative shadow-2xl">
            <button
              onClick={() => {
                setPayingPurchase(null);
                setPayAmount(0);
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition cursor-pointer"
            >
              <X size={18} />
            </button>
            
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-2 border-b border-slate-800 pb-2 flex items-center gap-1">
              <span>REGISTER SUPPLY PAYMENT</span>
            </h3>
            
            <p className="text-[10px] text-slate-400 uppercase font-mono tracking-wider mb-4">
              Invoice Code: <span className="text-red-400">{payingPurchase.invoiceNo}</span>
            </p>

            <div className="space-y-4 font-sans">
              <div className="p-3 bg-black/40 border border-slate-800 rounded-xl text-xs space-y-1.5 ">
                <div className="flex justify-between">
                  <span className="text-slate-400">Distributor:</span>
                  <span className="text-white font-bold">
                    {suppliers.find(s => s.id === payingPurchase.supplierId)?.name || 'Bulk Distributor'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Total Purchase Value:</span>
                  <span className="text-white font-mono">{payingPurchase.totalAmount.toLocaleString()} AED</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Outstanding Owed:</span>
                  <span className="text-red-400 font-black font-mono">{payingPurchase.dueAmount.toLocaleString()} AED</span>
                </div>
              </div>

              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  if (payAmount <= 0) return;
                  if (payAmount > payingPurchase.dueAmount) {
                    alert(`Error: Payment limits exceeded. Max allowed payload is ${payingPurchase.dueAmount} AED.`);
                    return;
                  }
                  const nextDue = Math.max(0, payingPurchase.dueAmount - payAmount);
                  updatePurchase(payingPurchase.id, { dueAmount: nextDue });
                  setPayingPurchase(null);
                  setPayAmount(0);
                }} 
                className="space-y-4"
              >
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Settlement Installment (AED)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    max={payingPurchase.dueAmount}
                    value={payAmount || ''}
                    onChange={(e) => setPayAmount(parseFloat(e.target.value) || 0)}
                    placeholder="e.g. 1000"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-sm text-white focus:outline-none text-center font-mono focus:border-red-500/50"
                  />
                  <div className="flex justify-between text-[9px] text-slate-400 px-1 pt-1 font-mono">
                    <span>Remaining Post Payment:</span>
                    <span className="font-bold text-emerald-400 flex items-center">
                      {Math.max(0, payingPurchase.dueAmount - payAmount).toLocaleString()} AED
                    </span>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-800/60">
                  <button
                    type="button"
                    onClick={() => {
                      setPayingPurchase(null);
                      setPayAmount(0);
                    }}
                    className="px-3 py-1.5 border border-slate-800 text-slate-400 text-[11px] rounded transition-all hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 bg-red-600 hover:bg-red-500 text-white text-[11px] font-black rounded-lg uppercase tracking-wide cursor-pointer transition shadow-[0_0_15px_rgba(239,68,68,0.3)] animate-pulse"
                  >
                    Commit AED Payment
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      {/* QUICK NEW PRODUCT SKU CREATOR POPUP REGISTRATION MODAL */}
      {isAddingProduct && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 max-w-md w-full p-6 sm:p-8 rounded-2xl relative shadow-[0_0_50px_rgba(0,0,0,0.85)]">
            <button
              type="button"
              onClick={() => setIsAddingProduct(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition p-1 hover:bg-slate-800 rounded-lg"
            >
              <X size={18} />
            </button>

            <form onSubmit={handleQuickAddProductSubmit} className="space-y-4">
              <div>
                <h3 className="text-base font-black text-white uppercase tracking-tight">Quick Model Registry</h3>
                <p className="text-[10px] text-slate-450 mt-0.5">Register a brand new smartphone specification into the central inventory template</p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                {/* Brand */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Brand</label>
                  <select
                    value={newProductBrand}
                    onChange={(e) => setNewProductBrand(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-xl py-1.5 px-3 text-white focus:outline-none"
                  >
                    {['Apple', 'Samsung', 'Vivo', 'Oppo', 'Realme', 'iQOO', 'Xiaomi', 'OnePlus', 'Honor', 'Nokia'].map(b => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>

                {/* Category */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Category</label>
                  <select
                    value={newProductCategory}
                    onChange={(e) => setNewProductCategory(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-xl py-1.5 px-3 text-white focus:outline-none"
                  >
                    {['Flagship', 'Mid Range', 'Low Range', 'Keypad'].map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Name */}
              <div className="space-y-1 text-xs">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Product Display Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Galaxy S24 Ultra, iPhone 16 Pro"
                  value={newProductName}
                  onChange={(e) => setNewProductName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-850 rounded-xl py-1.5 px-3 text-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                {/* RamROM */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Spec (RAM/ROM)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 12GB/512GB"
                    value={newProductRamRom}
                    onChange={(e) => setNewProductRamRom(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-xl py-1.5 px-3 text-white focus:outline-none font-mono"
                  />
                </div>

                {/* Color */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Colorway</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Titanium Blue"
                    value={newProductColor}
                    onChange={(e) => setNewProductColor(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-xl py-1.5 px-3 text-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-xs">
                {/* Cost */}
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-400 uppercase block truncate">Purchase (AED)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="Cost price"
                    value={newProductPurchasePrice || ''}
                    onChange={(e) => setNewProductPurchasePrice(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-xl py-1.5 px-2 text-white text-center focus:outline-none font-mono"
                  />
                </div>

                {/* Selling */}
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-400 uppercase block truncate">Selling (AED)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="Selling price"
                    value={newProductSellingPrice || ''}
                    onChange={(e) => setNewProductSellingPrice(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-xl py-1.5 px-2 text-emerald-400 text-center font-bold focus:outline-none font-mono"
                  />
                </div>

                {/* Min stock */}
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-400 uppercase block truncate">Min Stock Alert</label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="Stock limit"
                    value={newProductMinStock}
                    onChange={(e) => setNewProductMinStock(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-xl py-1.5 px-2 text-white text-center focus:outline-none font-mono font-bold"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-800/50">
                <button
                  type="button"
                  onClick={() => setIsAddingProduct(false)}
                  className="px-4 py-2 border border-slate-800 text-slate-400 rounded-xl hover:text-white transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-red-600 hover:bg-red-500 text-white font-extrabold uppercase rounded-xl transition shadow-[0_0_15px_rgba(239,68,68,0.2)]"
                >
                  Create Model SKU
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW DETAILS MODAL PORTAL */}
      {viewingPurchase && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fadeIn text-xs">
          <div className="bg-[#0D1117] border border-slate-800 max-w-2xl w-full p-6 pb-5 rounded-2xl relative space-y-4 shadow-2xl">
            <button
              onClick={() => setViewingPurchase(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition cursor-pointer"
            >
              <X size={18} />
            </button>
            <div className="border-b border-slate-800 pb-3 flex justify-between items-center">
              <div>
                <span className="text-[10px] bg-red-600/10 border border-red-500/20 text-red-400 px-2.5 py-0.5 rounded font-black uppercase tracking-wider">INWARD ENTRY FILE</span>
                <h3 className="text-sm font-black text-white mt-1.5 font-mono tracking-wider">Ref: {viewingPurchase.invoiceNo}</h3>
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5">Date: {viewingPurchase.date.split('T')[0]}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-slate-900/40 rounded-xl border border-slate-800/60 space-y-1">
                <span className="text-[9px] font-bold text-slate-400 uppercase">Supplier Details</span>
                <h4 className="text-xs font-black text-slate-100">
                  {suppliers.find(s => s.id === viewingPurchase.supplierId)?.name || 'Bulk Distributor'}
                </h4>
                <p className="text-[10px] text-slate-500">
                  Mob: {suppliers.find(s => s.id === viewingPurchase.supplierId)?.mobile || '---'}
                </p>
                <p className="text-[10px] text-slate-500">
                  TRN Code: {suppliers.find(s => s.id === viewingPurchase.supplierId)?.vatNumber || '---'}
                </p>
              </div>

              <div className="p-3 bg-slate-900/40 rounded-xl border border-slate-800/60 space-y-1">
                <span className="text-[9px] font-bold text-slate-400 uppercase">Invoice Money Summary</span>
                <div className="flex justify-between text-[11px] pt-1">
                  <span className="text-slate-400">Total Purchase:</span>
                  <span className="font-bold text-white">{viewingPurchase.totalAmount?.toLocaleString()} AED</span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">Paid Amount:</span>
                  <span className="font-bold text-emerald-400">{(viewingPurchase.totalAmount - viewingPurchase.dueAmount)?.toLocaleString()} AED</span>
                </div>
                <div className="flex justify-between text-[11px] border-t border-slate-800 pt-1 mt-1 text-xs">
                  <span className="text-slate-400 font-bold">Outstanding:</span>
                  <span className="font-extrabold text-yellow-500">{viewingPurchase.dueAmount?.toLocaleString()} AED</span>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Items Replenished ({viewingPurchase.items?.length || 0} unit)</span>
              <div className="border border-slate-800 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
                <table className="w-full text-left font-sans text-[11px]">
                  <thead className="bg-[#141A24] border-b border-slate-800 text-slate-400 font-bold text-[9px] uppercase">
                    <tr>
                      <th className="p-2.5">Device Model / Specification</th>
                      <th className="p-2.5">IMEI Serial No</th>
                      <th className="p-2.5 text-right">Inward Cost</th>
                      <th className="p-2.5 text-right">Target Retail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850 bg-slate-950/20 text-slate-300">
                    {viewingPurchase.items?.map((item: any, idx: number) => {
                      const prodName = products.find(p => p.id === item.productId)?.name || item.productName || 'Unknown Device Model';
                      return (
                        <tr key={idx} className="hover:bg-slate-905">
                          <td className="p-2.5 font-bold text-slate-200">{prodName}</td>
                          <td className="p-2.5 font-mono select-all text-red-400">{item.imei}</td>
                          <td className="p-2.5 text-right font-bold text-white">{item.purchaseRate?.toLocaleString()} AED</td>
                          <td className="p-2.5 text-right text-slate-400">{item.sellingRate?.toLocaleString() || '---'} AED</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {viewingPurchase.notes && (
              <div className="p-3 bg-[#111622] rounded-xl border border-slate-800/40">
                <span className="text-[9px] font-bold text-slate-500 uppercase block mb-1">Administrative Notes / Comments</span>
                <p className="text-slate-300 text-xs leading-relaxed italic">"{viewingPurchase.notes}"</p>
              </div>
            )}

            <div className="flex justify-end pt-2 border-t border-slate-800/50">
              <button
                type="button"
                onClick={() => setViewingPurchase(null)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition cursor-pointer"
              >
                Close Record
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT MODAL PORTAL */}
      {editingPurchase && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fadeIn text-xs">
          <div className="bg-[#0D1117] border border-slate-800 max-w-2xl w-full p-6 pb-5 rounded-2xl relative space-y-4 shadow-2xl">
            <button
              onClick={() => setEditingPurchase(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition cursor-pointer"
            >
              <X size={18} />
            </button>
            <div className="border-b border-slate-800 pb-3">
              <span className="text-[10px] bg-blue-600/10 border border-blue-500/20 text-blue-400 px-2.5 py-0.5 rounded font-black uppercase tracking-wider">EDIT INWARD ENTRY</span>
              <h3 className="text-sm font-black text-white mt-1.5 font-mono tracking-wider">Invoice No: {editingPurchase.invoiceNo}</h3>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Supplying Entity</label>
                <select
                  value={editSupplierId}
                  onChange={(e) => setEditSupplierId(e.target.value)}
                  className="w-full bg-[#0E1218] border border-slate-800 text-slate-100 rounded-xl py-2 px-3 focus:outline-none"
                >
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.vatNumber || 'No TRN'})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Outlet Branch Location</label>
                <select
                  value={editBranchId}
                  onChange={(e) => setEditBranchId(e.target.value)}
                  className="w-full bg-[#0E1218] border border-slate-800 text-slate-100 rounded-xl py-2 px-3 focus:outline-none"
                >
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* List of items that can be edited */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Items Catalog & Pricing Configuration</span>
              <div className="border border-slate-800 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
                <table className="w-full text-left font-sans text-[11px]">
                  <thead className="bg-[#141A24] border-b border-slate-800 text-slate-400 font-bold text-[9px] uppercase">
                    <tr>
                      <th className="p-2.5">IMEI / Serial</th>
                      <th className="p-2.5">Map to SKU Model</th>
                      <th className="p-2.5 text-center w-28">Cost (AED)</th>
                      <th className="p-2.5 text-center w-28">Retail (AED)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850 bg-slate-950/20">
                    {editItems.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-905">
                        <td className="p-2.5 font-mono select-all text-red-400 align-middle">{item.imei}</td>
                        <td className="p-2.5 align-middle">
                          <select
                            value={item.productId}
                            onChange={(e) => {
                              const pId = e.target.value;
                              const prodObj = products.find(p => p.id === pId);
                              setEditItems(prev => prev.map((itm, i) => i === idx ? { 
                                ...itm, 
                                productId: pId,
                                productName: prodObj?.name || 'Unknown' 
                              } : itm));
                            }}
                            className="bg-[#0E1218] border border-slate-800 rounded px-1.5 py-1 text-[11px] text-white focus:outline-none max-w-xs"
                          >
                            {products.map(p => (
                              <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                          </select>
                        </td>
                        <td className="p-2 p-y-1 align-middle text-center">
                          <input
                            type="number"
                            min="0"
                            value={item.purchaseRate || ''}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value) || 0;
                              setEditItems(prev => prev.map((itm, i) => i === idx ? { ...itm, purchaseRate: val } : itm));
                            }}
                            className="w-24 bg-[#0E1218] border border-slate-800 rounded py-1 px-1.5 text-center text-xs text-white focus:outline-none"
                          />
                        </td>
                        <td className="p-2 p-y-1 align-middle text-center">
                          <input
                            type="number"
                            min="0"
                            value={item.sellingRate || ''}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value) || 0;
                              setEditItems(prev => prev.map((itm, i) => i === idx ? { ...itm, sellingRate: val } : itm));
                            }}
                            className="w-24 bg-[#0E1218] border border-slate-800 rounded py-1 px-1.5 text-center text-xs text-white focus:outline-none"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1 bg-slate-900/40 p-3 rounded-xl border border-slate-800/80 flex flex-col justify-center">
                <div className="flex justify-between text-xs pb-1">
                  <span className="text-[#9BA3AF]">Recalculated Cost:</span>
                  <span className="font-extrabold text-white font-mono">
                    {editItems.reduce((sum, item) => sum + item.purchaseRate, 0).toLocaleString()} AED
                  </span>
                </div>
                <div className="flex justify-between text-xs border-t border-slate-800/60 pt-1.5 mt-1.5 font-bold">
                  <span className="text-[#9BA3AF]">Outstanding Bal:</span>
                  <span className="text-yellow-500 font-mono">
                    {Math.max(0, editItems.reduce((sum, item) => sum + item.purchaseRate, 0) - editPaidAmount).toLocaleString()} AED
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Modify Cash Paid Amount (AED)</label>
                <input
                  type="number"
                  min="0"
                  max={editItems.reduce((sum, item) => sum + item.purchaseRate, 0)}
                  value={editPaidAmount || ''}
                  onChange={(e) => setEditPaidAmount(Math.min(
                    editItems.reduce((sum, item) => sum + item.purchaseRate, 0),
                    parseFloat(e.target.value) || 0
                  ))}
                  className="w-full bg-[#0E1218] border border-slate-800 rounded-xl py-2 px-3 text-xs text-white focus:outline-none"
                  placeholder="Cash Paid Sum"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase">Purchase docket notes</label>
              <textarea
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-xs py-1.5 px-3 rounded-xl focus:outline-none placeholder-slate-600 h-14 resize-none"
                placeholder="Modify administrative comments..."
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-800/50">
              <button
                type="button"
                onClick={() => setEditingPurchase(null)}
                className="px-5 py-2 border border-slate-800 text-slate-400 rounded-xl hover:text-white transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEditPurchase}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white font-extrabold uppercase rounded-xl transition shadow-[0_0_15px_rgba(37,99,235,0.2)] cursor-pointer"
              >
                Apply Modifications
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
