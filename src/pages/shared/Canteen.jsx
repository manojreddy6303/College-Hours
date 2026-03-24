import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, addDoc, updateDoc, doc, deleteDoc, serverTimestamp, orderBy, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { FiPlus, FiTrash2, FiCheck, FiX, FiCoffee, FiEdit2 } from 'react-icons/fi';
import { clsx } from 'clsx';

export default function Canteen() {
  const { userData } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState('breakfast');
  const [price, setPrice] = useState('');
  const [available, setAvailable] = useState(true);
  const [isVeg, setIsVeg] = useState(true);

  const isCanteenStaff = userData?.role === 'staff' && userData?.subRole === 'canteen_staff';

  useEffect(() => {
    const q = query(collection(db, 'canteen'), orderBy('category'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setItems(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const openForm = (item = null) => {
     if (item) {
        setEditingId(item.id);
        setItemName(item.itemName);
        setCategory(item.category);
        setPrice(item.price.toString());
        setAvailable(item.available !== false); // default true if missing
        setIsVeg(item.isVeg !== false); // default true
     } else {
        setEditingId(null);
        setItemName(''); setPrice(''); setAvailable(true); setIsVeg(true); setCategory('breakfast');
     }
     setShowForm(true);
  };

  const closeForm = () => {
      setShowForm(false);
      setEditingId(null);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
         await updateDoc(doc(db, 'canteen', editingId), {
            itemName, category, price: Number(price), available, isVeg,
            updatedBy: userData.name, updatedAt: serverTimestamp()
         });
      } else {
         await addDoc(collection(db, 'canteen'), {
            itemName, category, price: Number(price), available, isVeg,
            updatedBy: userData.name, createdAt: serverTimestamp()
         });
      }
      closeForm();
    } catch (err) {
      console.error("Error saving item:", err);
    }
  };

  const handleToggleAvailable = async (id, currentAvail) => {
    try {
      await updateDoc(doc(db, 'canteen', id), {
        available: !currentAvail,
        updatedAt: serverTimestamp(),
        updatedBy: userData.name
      });
    } catch (err) {
      console.error("Error toggling:", err);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Permanently delete this food item?")) {
      await deleteDoc(doc(db, 'canteen', id));
    }
  };

  if (loading) return <div>Loading...</div>;

  const categories = ['breakfast', 'lunch', 'snacks', 'drinks'];

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center pb-4 border-b border-card-border">
        <div>
           <h1 className="text-2xl font-bold text-slate-900">Canteen Menu</h1>
           <p className="text-slate-500 mt-1">Check today's delicious offerings.</p>
        </div>
        {isCanteenStaff && !showForm && (
          <button 
            onClick={() => openForm()}
            className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-5 py-2.5 rounded-lg text-sm font-bold transition-colors shadow-sm"
          >
            <FiPlus /> Add Food Item
          </button>
        )}
      </div>

      {showForm && isCanteenStaff && (
        <div className="card p-6 border-l-4 border-l-orange-500 animate-in fade-in slide-in-from-top-4 shadow-sm bg-white">
          <h2 className="text-lg font-bold mb-4 flex items-center gap-2"><FiCoffee className="text-orange-500" /> {editingId ? 'Edit Menu Item' : 'New Menu Item'}</h2>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium mb-1">Item Name</label>
                <input type="text" required placeholder="e.g. Masala Dosa" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-orange-500 outline-none" value={itemName} onChange={e => setItemName(e.target.value)} />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium mb-1">Category</label>
                <div className="flex gap-2">
                   {categories.map(c => (
                      <button 
                         type="button" 
                         key={c}
                         onClick={() => setCategory(c)}
                         className={clsx("flex-1 py-2 text-xs font-bold rounded-lg border capitalize transition-colors", category === c ? 'bg-orange-100 border-orange-300 text-orange-800' : 'bg-slate-50 border-slate-200 text-slate-600')}
                      >
                         {c}
                      </button>
                   ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Price (₹)</label>
                <input type="number" step="0.5" required min="0" placeholder="0.00" className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-orange-500 outline-none text-xl font-bold text-orange-600" value={price} onChange={e => setPrice(e.target.value)} />
              </div>
            </div>
            
            <div className="flex items-center gap-6 pt-2 pb-2">
                <label className="flex items-center gap-2 cursor-pointer text-sm font-bold text-slate-700">
                  <input type="checkbox" className="w-5 h-5 accent-green-600 bg-slate-100 border-slate-300 rounded" checked={isVeg} onChange={e => setIsVeg(e.target.checked)} />
                  <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-green-500 inline-block border border-green-700"></span> Pure Vegetarian</span>
                </label>
                
                <label className="flex items-center gap-2 cursor-pointer text-sm font-bold text-slate-700">
                  <input type="checkbox" className="w-5 h-5 accent-blue-600 bg-slate-100 border-slate-300 rounded" checked={available} onChange={e => setAvailable(e.target.checked)} />
                  {available ? 'Currently Available' : 'Out of Stock'}
                </label>
            </div>
            
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 mt-2">
              <button type="button" onClick={closeForm} className="px-5 py-2 text-slate-600 border border-slate-300 bg-white hover:bg-slate-50 rounded-lg text-sm font-bold transition-colors">Cancel</button>
              <button type="submit" className="px-5 py-2 bg-orange-500 text-white rounded-lg text-sm font-bold hover:bg-orange-600 transition-colors shadow">{editingId ? 'Save Changes' : 'Add Item'}</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {categories.map(cat => {
          const catItems = items.filter(i => i.category === cat);
          if (catItems.length === 0) return null;
          return (
            <div key={cat} className="card overflow-hidden h-fit border border-slate-200 shadow-sm animate-in zoom-in-95">
              <div className="bg-slate-800 px-6 py-4 flex items-center justify-between">
                <h2 className="text-xl font-black text-white capitalize tracking-wide">{cat}</h2>
                <div className="px-3 py-1 bg-slate-700 text-slate-300 text-xs font-bold rounded-full">{catItems.length} items</div>
              </div>
              <ul className="divide-y divide-slate-100">
                {catItems.map(item => {
                   const isItemAvail = item.available !== false;
                   const isItemVeg = item.isVeg !== false;
                   
                   return (
                   <li key={item.id} className={clsx("p-5 flex items-center justify-between hover:bg-slate-50 transition-colors group", !isItemAvail && "opacity-70 bg-slate-50/50")}>
                    <div className="flex flex-col gap-1 w-full mr-4">
                      <div className="flex justify-between items-start w-full">
                         <div className="flex items-center gap-2">
                           <span title={isItemVeg ? "Vegetarian" : "Non-Vegetarian"} className={clsx("w-3 h-3 rounded-full flex-shrink-0 border", isItemVeg ? "bg-green-500 border-green-700" : "bg-red-500 border-red-700")} />
                           <h4 className={clsx("font-extrabold text-lg text-slate-800 line-clamp-1", !isItemAvail && "line-through text-slate-500")}>
                             {item.itemName}
                           </h4>
                         </div>
                         <div className="text-lg font-black text-orange-600">₹{item.price.toFixed(2)}</div>
                      </div>
                      
                      <div className="flex items-center gap-3 mt-1 pl-5 text-xs font-semibold">
                         <span className={clsx("px-2 py-0.5 rounded text-[10px] uppercase tracking-wider border", isItemAvail ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-red-50 text-red-700 border-red-200")}>
                           {isItemAvail ? 'Available' : 'Out of Stock'}
                         </span>
                      </div>
                    </div>

                    {isCanteenStaff && (
                      <div className="flex flex-col sm:flex-row items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 ml-2 border-l pl-4 border-slate-200">
                        <button onClick={() => handleToggleAvailable(item.id, isItemAvail)} className="text-[10px] uppercase font-bold text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 rounded w-full flex justify-center whitespace-nowrap">
                          {isItemAvail ? 'Mark Empty' : 'Mark Stocked'}
                        </button>
                        <div className="flex gap-1 w-full justify-center">
                           <button onClick={() => openForm(item)} className="p-1.5 text-blue-500 hover:bg-blue-50 rounded bg-white border border-slate-200">
                              <FiEdit2 size={14}/>
                           </button>
                           <button onClick={() => handleDelete(item.id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded bg-white border border-slate-200">
                              <FiTrash2 size={14}/>
                           </button>
                        </div>
                      </div>
                    )}
                  </li>
                )})}
              </ul>
            </div>
          );
        })}
      </div>
      {items.length === 0 && (
        <div className="p-12 text-center text-slate-500 card col-span-full border-dashed">The cafeteria menu is currently empty.</div>
      )}
    </div>
  );
}
