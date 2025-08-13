'use client';

import React, { useState, useEffect, useRef } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Upload, TrendingUp, Plus, Edit2, Trash2, Check, X, Camera, BarChart3, Image as ImageIcon, MoreVertical, AlertCircle } from 'lucide-react';

// --- TYPE DEFINITIONS ---
interface Trade {
    id: number;
    date: string;
    pair: string;
    type: 'BUY' | 'SELL';
    entryPrice: number;
    exitPrice: number;
    lotSize: number;
    profit: number;
    reason: string;
    notes?: string;
    image?: string | null;
}

interface FormData {
    date: string;
    pair: string;
    type: 'BUY' | 'SELL';
    entryPrice: string;
    exitPrice: string;
    lotSize: string;
    profit: string;
    reason: string;
    notes: string;
    image: string | null;
}

// --- HELPER & UI COMPONENTS ---

const InputField = ({ label, id, ...props }: { label: string; id: string; [key: string]: any }) => (
    <div>
        <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
        <input id={id} {...props} className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-shadow" />
    </div>
);

const SelectField = ({ label, id, options, ...props }: { label: string; id: string; options: string[]; [key: string]: any }) => (
    <div>
        <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
        <select id={id} {...props} className="w-full px-3 py-2 border border-gray-300 bg-white rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-shadow">
            <option value="">Pilih...</option>
            {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
        </select>
    </div>
);

const StatCard = ({ title, value, icon, colorClass }: { title: string; value: string | number; icon: React.ReactNode; colorClass: string }) => (
    <div className="bg-white p-5 rounded-xl shadow-md flex items-center space-x-4 transition-transform hover:scale-105">
        <div className={`p-3 rounded-full ${colorClass} bg-opacity-10`}>
            {icon}
        </div>
        <div>
            <p className="text-sm text-gray-500 font-medium">{title}</p>
            <p className="text-2xl font-bold text-gray-800">{value}</p>
        </div>
    </div>
);

const ConfirmationModal = ({ isOpen, onClose, onConfirm, title, children }: { isOpen: boolean; onClose: () => void; onConfirm: () => void; title: string; children: React.ReactNode }) => {
    if (!isOpen) return null;

    return (
        <div className="absolute inset-0 bg-gray-900 bg-opacity-30 backdrop-blur-sm z-50 flex justify-center items-center p-4">
            <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
                <h3 className="text-lg font-bold text-gray-800 mb-4">{title}</h3>
                <div className="text-gray-600 mb-6">{children}</div>
                <div className="flex justify-end space-x-3">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 transition-colors">
                        Batal
                    </button>
                    <button onClick={onConfirm} className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors">
                        Konfirmasi
                    </button>
                </div>
            </div>
        </div>
    );
};

// --- MAIN PAGE COMPONENT ---
export default function TradingJournalPage() {
    // --- STATE MANAGEMENT ---
    const getInitialFormData = (): FormData => ({
        date: new Date().toISOString().split('T')[0],
        pair: 'XAUUSD', // Default to XAUUSD
        type: 'BUY',
        entryPrice: '',
        exitPrice: '',
        lotSize: '',
        profit: '',
        reason: '',
        notes: '',
        image: null
    });

    const [trades, setTrades] = useState<Trade[]>([]);
    const [isClient, setIsClient] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [editingTrade, setEditingTrade] = useState<Trade | null>(null);
    const [tradeToDelete, setTradeToDelete] = useState<number | null>(null);
    const [formData, setFormData] = useState<FormData>(getInitialFormData());
    const [growthData, setGrowthData] = useState<{ date: string; balance: number }[]>([]);
    const [initialBalance, setInitialBalance] = useState(1000);

    // --- EFFECTS ---

    // Load trades and initial balance from localStorage on initial client-side render
    useEffect(() => {
        setIsClient(true);
        try {
            const savedTrades = localStorage.getItem('tradingJournalTrades_XAU');
            const initialTrades: Trade[] = savedTrades ? JSON.parse(savedTrades) : [
                { id: 1, date: '2025-08-12', pair: 'XAUUSD', type: 'BUY', entryPrice: 2300.50, exitPrice: 2310.50, lotSize: 0.1, profit: 100.00, reason: 'Break of resistance, retest confirmation', image: null, notes: 'Target hit perfectly.' },
                { id: 2, date: '2025-08-14', pair: 'XAUUSD', type: 'SELL', entryPrice: 2315.00, exitPrice: 2318.00, lotSize: 0.05, profit: -15.00, reason: 'False breakout, stopped out', image: null, notes: 'Market was too volatile before news.' }
            ];
            setTrades(initialTrades);

            const savedBalance = localStorage.getItem('tradingJournalInitialBalance_XAU');
            setInitialBalance(savedBalance ? parseFloat(savedBalance) : 1000);

        } catch (error) {
            console.error("Could not parse data from localStorage", error);
            setTrades([]);
            setInitialBalance(1000);
        }
    }, []);

    // Persist trades and initial balance to localStorage and update chart whenever they change
    useEffect(() => {
        if (isClient) {
            localStorage.setItem('tradingJournalTrades_XAU', JSON.stringify(trades));
            localStorage.setItem('tradingJournalInitialBalance_XAU', initialBalance.toString());

            const sortedTrades = [...trades].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
            let cumulativeBalance = initialBalance;
            const growth = [{ date: 'Start', balance: initialBalance }];

            sortedTrades.forEach(trade => {
                cumulativeBalance += trade.profit;
                growth.push({
                    date: new Date(trade.date).toLocaleDateString('en-CA'),
                    balance: cumulativeBalance,
                });
            });
            setGrowthData(growth);
        }
    }, [trades, initialBalance, isClient]);

    // --- CORE LOGIC ---
    const calculateProfit = (data: Partial<FormData>): number => {
        if (!data.entryPrice || !data.exitPrice || !data.lotSize) return 0;
        
        const entry = parseFloat(data.entryPrice);
        const exit = parseFloat(data.exitPrice);
        const lotSize = parseFloat(data.lotSize);
        
        const priceDifference = data.type === 'BUY' ? exit - entry : entry - exit;
        
        const contractSize = 100; // 100 ounces per standard lot
        const profit = priceDifference * lotSize * contractSize;
        
        return parseFloat(profit.toFixed(2));
    };

    const resetForm = () => {
        setFormData(getInitialFormData());
        setEditingTrade(null);
        setShowModal(false);
    };

    const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        
        const newOrUpdatedTrade: Trade = {
            id: editingTrade ? editingTrade.id : Date.now(),
            date: formData.date,
            pair: formData.pair,
            type: formData.type,
            reason: formData.reason,
            notes: formData.notes,
            image: formData.image,
            entryPrice: parseFloat(formData.entryPrice) || 0,
            exitPrice: parseFloat(formData.exitPrice) || 0,
            lotSize: parseFloat(formData.lotSize) || 0,
            profit: parseFloat(formData.profit) || 0,
        };

        if (editingTrade) {
            setTrades(trades.map(trade => (trade.id === editingTrade.id ? newOrUpdatedTrade : trade)));
        } else {
            setTrades([...trades, newOrUpdatedTrade]);
        }
        resetForm();
    };
    
    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const imageUrl = event.target?.result as string;
                setFormData({ ...formData, image: imageUrl });
            };
            reader.readAsDataURL(file);
        }
    };

    const handleEditClick = (trade: Trade) => {
        setFormData({
            date: trade.date,
            pair: trade.pair,
            type: trade.type,
            entryPrice: trade.entryPrice.toString(),
            exitPrice: trade.exitPrice.toString(),
            lotSize: trade.lotSize.toString(),
            profit: trade.profit.toString(),
            reason: trade.reason,
            notes: trade.notes || '',
            image: trade.image || null
        });
        setEditingTrade(trade);
        setShowModal(true);
    };

    const handleDeleteClick = (tradeId: number) => {
        setTradeToDelete(tradeId);
    };

    const confirmDelete = () => {
        if (tradeToDelete !== null) {
            setTrades(trades.filter(trade => trade.id !== tradeToDelete));
            setTradeToDelete(null);
        }
    };

    // --- DERIVED STATE & CONSTANTS ---
    const totalProfit = trades.reduce((sum, trade) => sum + (trade.profit || 0), 0);
    const winCount = trades.filter(t => t.profit > 0).length;
    const winRate = trades.length > 0 ? (winCount / trades.length * 100).toFixed(1) : 0;
    const currentBalance = initialBalance + totalProfit;

    // --- RENDER ---
    return (
        <main className="bg-slate-100 min-h-screen font-sans text-gray-800 relative">
            <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
                <header className="flex flex-col sm:flex-row items-center justify-between mb-8 gap-4 flex-wrap">
                    <h1 className="text-2xl md:text-3xl font-bold text-slate-800 flex items-center">
                        <TrendingUp className="mr-3 text-indigo-600" size={32} />
                        XAU/USD Trading Journal
                    </h1>
                    <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
                        <div className="flex items-center gap-2">
                            <label htmlFor="initialBalance" className="text-sm font-medium text-gray-600 whitespace-nowrap">Saldo Awal ($):</label>
                            <input
                                type="number"
                                id="initialBalance"
                                value={initialBalance}
                                onChange={(e) => setInitialBalance(parseFloat(e.target.value) || 0)}
                                className="w-32 px-2 py-1 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                            />
                        </div>
                        <button
                            onClick={() => { setEditingTrade(null); setFormData(getInitialFormData()); setShowModal(true); }}
                            className="w-full sm:w-auto bg-indigo-600 text-white px-5 py-2.5 rounded-lg font-semibold flex items-center justify-center shadow-md hover:bg-indigo-700 transition-all duration-300 transform hover:scale-105"
                        >
                            <Plus className="mr-2" size={20} />
                            Tambah Trade Baru
                        </button>
                    </div>
                </header>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    <StatCard title="Saldo Saat Ini" value={`$${currentBalance.toFixed(2)}`} icon={<BarChart3 size={24} />} colorClass="text-indigo-600" />
                    <StatCard title="Total P/L" value={`$${totalProfit.toFixed(2)}`} icon={<TrendingUp size={24} />} colorClass={totalProfit >= 0 ? "text-green-600" : "text-red-600"} />
                    <StatCard title="Win Rate" value={`${winRate}%`} icon={<Check size={24} />} colorClass="text-purple-600" />
                    <StatCard title="Total Trades" value={trades.length} icon={<BarChart3 size={24} />} colorClass="text-orange-600" />
                </div>

                <div className="bg-white rounded-xl shadow-md p-4 sm:p-6 mb-8">
                    <h3 className="text-xl font-semibold mb-4 text-slate-700">Pertumbuhan Akun</h3>
                    <div className="w-full h-[300px]">
                        {isClient && (
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={growthData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                                    <defs>
                                        <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.7}/>
                                            <stop offset="95%" stopColor="#4F46E5" stopOpacity={0.1}/>
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                                    <YAxis tickFormatter={(tick) => `$${tick}`} tick={{ fontSize: 12 }} domain={['dataMin - 100', 'dataMax + 100']} />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: '#fff', border: '1px solid #ddd', borderRadius: '8px' }}
                                        labelStyle={{ fontWeight: 'bold' }}
                                        formatter={(value: number) => [`$${value.toFixed(2)}`, 'Balance']}
                                    />
                                    <Area type="monotone" dataKey="balance" stroke="#4F46E5" strokeWidth={2} fillOpacity={1} fill="url(#colorBalance)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </div>

                <h2 className="text-2xl font-bold text-slate-800 mb-4">Riwayat Trade</h2>
                {trades.length > 0 ? (
                    <div className="space-y-4">
                        {trades.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(trade => (
                            <TradeCard key={trade.id} trade={trade} onEdit={handleEditClick} onDelete={handleDeleteClick} />
                        ))}
                    </div>
                ) : (
                    <div className="bg-white rounded-lg shadow-md p-12 text-center text-gray-500">
                        <TrendingUp size={48} className="mx-auto text-gray-400 mb-4" />
                        <h3 className="text-lg font-medium text-gray-800 mb-2">Belum Ada Trade</h3>
                        <p>Klik "Tambah Trade Baru" untuk mencatat posisi pertama Anda!</p>
                    </div>
                )}
            </div>
            
            <TradeModal 
                isOpen={showModal} 
                onClose={resetForm}
                onSubmit={handleFormSubmit}
                formData={formData}
                setFormData={setFormData}
                editingTrade={editingTrade}
                handleImageUpload={handleImageUpload}
                calculateProfit={calculateProfit}
            />

            <ConfirmationModal
                isOpen={tradeToDelete !== null}
                onClose={() => setTradeToDelete(null)}
                onConfirm={confirmDelete}
                title="Hapus Trade"
            >
                Anda yakin ingin menghapus catatan trade ini secara permanen? Tindakan ini tidak dapat dibatalkan.
            </ConfirmationModal>
        </main>
    );
}


// --- SUB-COMPONENTS ---

const TradeCard = ({ trade, onEdit, onDelete }: { trade: Trade; onEdit: (trade: Trade) => void; onDelete: (id: number) => void; }) => {
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <div className="bg-white rounded-xl shadow-md p-5 transition-shadow hover:shadow-lg">
            <div className="flex flex-col md:flex-row gap-6">
                <div className="flex-grow">
                    <div className="flex items-start justify-between mb-3">
                        <div>
                            <div className="flex items-center gap-3 mb-1">
                                <h3 className="text-xl font-bold text-gray-800">{trade.pair}</h3>
                                <span className={`px-3 py-1 text-xs font-semibold rounded-full ${trade.type === 'BUY' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{trade.type}</span>
                            </div>
                            <p className="text-sm text-gray-500">{new Date(trade.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}</p>
                        </div>
                        <div className="relative" ref={menuRef}>
                            <button onClick={() => setMenuOpen(!menuOpen)} className="p-2 text-gray-500 hover:bg-gray-100 rounded-full">
                                <MoreVertical size={20} />
                            </button>
                            {menuOpen && (
                                <div className="absolute right-0 mt-2 w-40 bg-white rounded-md shadow-lg z-10 border">
                                    <button onClick={() => { onEdit(trade); setMenuOpen(false); }} className="w-full text-left flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                                        <Edit2 size={14} className="mr-2" /> Edit
                                    </button>
                                    <button onClick={() => { onDelete(trade.id); setMenuOpen(false); }} className="w-full text-left flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50">
                                        <Trash2 size={14} className="mr-2" /> Hapus
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2 text-sm mb-4">
                        <div><span className="text-gray-500">Entry:</span><span className="ml-2 font-medium">{trade.entryPrice}</span></div>
                        <div><span className="text-gray-500">Exit:</span><span className="ml-2 font-medium">{trade.exitPrice}</span></div>
                        <div><span className="text-gray-500">Lot Size:</span><span className="ml-2 font-medium">{trade.lotSize}</span></div>
                        <div className="col-span-2 sm:col-span-3"><span className="text-gray-500">P/L:</span><span className={`ml-2 font-bold ${trade.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>${trade.profit.toFixed(2)}</span></div>
                    </div>
                    
                    <div className="space-y-3 text-sm">
                        <div>
                            <p className="font-semibold text-gray-700">Alasan Entry:</p>
                            <p className="text-gray-600">{trade.reason}</p>
                        </div>
                        {trade.notes && (
                            <div>
                                <p className="font-semibold text-gray-700">Catatan:</p>
                                <p className="text-gray-600 italic">"{trade.notes}"</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="w-full md:w-64 lg:w-72 flex-shrink-0">
                    {trade.image ? (
                        <div className="relative group">
                            <img src={trade.image} alt="Trade chart" className="w-full h-48 object-cover rounded-lg border border-gray-200" />
                        </div>
                    ) : (
                        <div className="w-full h-48 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center text-gray-400">
                            <ImageIcon size={32} className="mb-2" />
                            <span className="text-sm font-medium">Tidak ada gambar</span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const TradeModal = ({ isOpen, onClose, onSubmit, formData, setFormData, editingTrade, handleImageUpload, calculateProfit }: { isOpen: boolean; onClose: () => void; onSubmit: (e: React.FormEvent<HTMLFormElement>) => void; formData: FormData; setFormData: React.Dispatch<React.SetStateAction<FormData>>; editingTrade: Trade | null; handleImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void; calculateProfit: (data: Partial<FormData>) => number; }) => {
    const [error, setError] = useState('');

    if (!isOpen) return null;

    const handleAutoCalculate = () => {
        const profit = calculateProfit(formData);
        setFormData({ ...formData, profit: profit.toString() });
    };

    const isCalculationPossible = formData.entryPrice && formData.exitPrice && formData.lotSize && formData.pair;

    const localOnSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!formData.date || !formData.pair || !formData.reason || !formData.profit) {
            setError('Kolom dengan tanda * wajib diisi.');
            return;
        }
        setError('');
        onSubmit(e);
    };

    return (
        <div className="absolute inset-0 bg-gray-900 bg-opacity-30 backdrop-blur-sm z-40 flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                <form onSubmit={localOnSubmit}>
                    <div className="p-6 sm:p-8">
                        <div className="flex justify-between items-start mb-6">
                            <h2 className="text-2xl font-bold text-gray-800">{editingTrade ? 'Edit Trade' : 'Tambah Trade Baru'}</h2>
                            <button type="button" onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full">
                                <X size={24} />
                            </button>
                        </div>
                        
                        {error && (
                            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-md relative mb-4 flex items-center">
                                <AlertCircle className="mr-2" size={20} />
                                <span>{error}</span>
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                            <InputField id="date" label="Tanggal *" type="date" value={formData.date} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({...formData, date: e.target.value})} required />
                            <SelectField id="pair" label="Pasangan Mata Uang *" value={formData.pair} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setFormData({...formData, pair: e.target.value})} options={['XAUUSD']} required />
                            <SelectField id="type" label="Tipe *" value={formData.type} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setFormData({...formData, type: e.target.value})} options={['BUY', 'SELL']} />
                            <InputField id="lotSize" label="Lot Size" type="number" step="0.01" min="0" value={formData.lotSize} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({...formData, lotSize: e.target.value})} />
                            <InputField id="entryPrice" label="Harga Entry" type="number" step="0.01" min="0" value={formData.entryPrice} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({...formData, entryPrice: e.target.value})} />
                            <InputField id="exitPrice" label="Harga Exit" type="number" step="0.01" min="0" value={formData.exitPrice} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({...formData, exitPrice: e.target.value})} />
                            
                            <div className="md:col-span-2">
                                <label htmlFor="profit" className="block text-sm font-medium text-gray-700 mb-1">Profit ($) *</label>
                                <div className="flex items-center space-x-2">
                                    <input id="profit" type="number" step="0.01" value={formData.profit} onChange={(e) => setFormData({...formData, profit: e.target.value})} required className="flex-grow w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-shadow" />
                                    <button type="button" onClick={handleAutoCalculate} disabled={!isCalculationPossible} className="px-3 py-2 text-sm font-semibold bg-indigo-100 text-indigo-700 rounded-md hover:bg-indigo-200 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors">
                                        Hitung Otomatis
                                    </button>
                                </div>
                            </div>
                            
                            <div className="md:col-span-2">
                                <label htmlFor="reason" className="block text-sm font-medium text-gray-700 mb-1">Alasan Entry *</label>
                                <textarea id="reason" value={formData.reason} onChange={(e) => setFormData({...formData, reason: e.target.value})} rows={3} className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500" required />
                            </div>
                            <div className="md:col-span-2">
                                <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-1">Catatan</label>
                                <textarea id="notes" value={formData.notes} onChange={(e) => setFormData({...formData, notes: e.target.value})} rows={3} className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500" />
                            </div>

                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Screenshot Chart</label>
                                <div className="flex items-center space-x-4">
                                    <label className="cursor-pointer bg-gray-100 border-2 border-dashed border-gray-300 rounded-lg p-4 hover:bg-gray-200 flex flex-col items-center transition-colors">
                                        <Camera className="text-gray-500 mb-1" size={24} />
                                        <span className="text-sm text-gray-600 font-medium">Upload</span>
                                        <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                                    </label>
                                    {formData.image && (
                                        <div className="relative">
                                            <img src={formData.image} alt="Trade screenshot" className="w-28 h-28 object-cover rounded-lg border" />
                                            <button type="button" onClick={() => setFormData({...formData, image: null})} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-600 shadow"><X size={14} /></button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="bg-gray-50 px-6 sm:px-8 py-4 flex justify-end space-x-3 rounded-b-xl">
                        <button type="button" onClick={onClose} className="px-5 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-semibold transition-colors">Batal</button>
                        <button type="submit" className="px-5 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-semibold transition-colors shadow-sm">{editingTrade ? 'Update Trade' : 'Simpan Trade'}</button>
                    </div>
                </form>
            </div>
        </div>
    );
};
