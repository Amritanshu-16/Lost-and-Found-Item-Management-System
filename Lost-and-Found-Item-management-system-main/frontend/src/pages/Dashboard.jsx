import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { PlusCircle, LogOut, Search, Edit2, Trash2 } from 'lucide-react';

function Dashboard() {
    const { token, user, logout } = useContext(AuthContext);
    const [items, setItems] = useState([]);
    const [itemName, setItemName] = useState('');
    const [description, setDescription] = useState('');
    const [type, setType] = useState('Lost');
    const [location, setLocation] = useState('');
    const [date, setDate] = useState('');
    const [contactInfo, setContactInfo] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    
    const [editId, setEditId] = useState(null);

    const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

    const fetchItems = async () => {
        try {
            const res = await axios.get(`${API}/items`);
            setItems(res.data);
        } catch (error) {
            console.error("Failed to fetch items", error);
        }
    };

    useEffect(() => {
        fetchItems();
    }, []);

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!searchQuery) {
            fetchItems();
            return;
        }
        try {
            const res = await axios.get(`${API}/items/search?name=${searchQuery}`);
            setItems(res.data);
        } catch (error) {
            console.error("Failed to search items", error);
        }
    };

    const handleAddItem = async (e) => {
        e.preventDefault();
        try {
            const itemData = { itemName, description, type, location, date: date || new Date(), contactInfo };
            if (editId) {
                await axios.put(`${API}/items/${editId}`, itemData, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setEditId(null);
            } else {
                await axios.post(`${API}/items`, itemData, {
                    headers: { Authorization: `Bearer ${token}` }
                });
            }
            clearForm();
            fetchItems();
        } catch (error) {
            console.error("Failed to save item", error);
        }
    };

    const handleEdit = (item) => {
        setEditId(item._id);
        setItemName(item.itemName);
        setDescription(item.description);
        setType(item.type);
        setLocation(item.location);
        setDate(item.date ? new Date(item.date).toISOString().split('T')[0] : '');
        setContactInfo(item.contactInfo);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this item?")) return;
        try {
            await axios.delete(`${API}/items/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            fetchItems();
        } catch (error) {
            console.error("Failed to delete item", error);
        }
    };

    const clearForm = () => {
        setItemName('');
        setDescription('');
        setType('Lost');
        setLocation('');
        setDate('');
        setContactInfo('');
        setEditId(null);
    };

    return (
        <div className="dashboard-container">
            <header className="dashboard-header">
                <div>
                    <h1 className="auth-title" style={{ textAlign: 'left', marginBottom: '0' }}>Lost & Found Campus</h1>
                    <p className="auth-subtitle" style={{ textAlign: 'left', marginBottom: '0', marginTop: '0.25rem' }}>Report and find lost items easily</p>
                </div>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    {user && <span style={{ fontWeight: 500, color: 'var(--text-color)' }}>User Account</span>}
                    <button onClick={logout} className="btn-logout"><LogOut size={16} /> Logout</button>
                </div>
            </header>

            <div className="main-content">
                <div className="panel">
                    <h2 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        {editId ? <><Edit2 size={20} /> Edit Item</> : <><PlusCircle size={20} /> Report Item</>}
                    </h2>
                    <form onSubmit={handleAddItem}>
                        <div className="form-group">
                            <label className="form-label">Item Name</label>
                            <input type="text" className="form-input" placeholder="E.g., Blue Backpack, iPhone 12" value={itemName} onChange={(e) => setItemName(e.target.value)} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Type</label>
                            <select className="form-input" value={type} onChange={(e) => setType(e.target.value)}>
                                <option value="Lost">Lost</option>
                                <option value="Found">Found</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Description</label>
                            <textarea className="form-input" placeholder="Detailed description of the item..." value={description} onChange={(e) => setDescription(e.target.value)} required rows="3"></textarea>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Location (Lost/Found)</label>
                            <input type="text" className="form-input" placeholder="E.g., Library 2nd Floor" value={location} onChange={(e) => setLocation(e.target.value)} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Date</label>
                            <input type="date" className="form-input" value={date} onChange={(e) => setDate(e.target.value)} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Contact Info</label>
                            <input type="text" className="form-input" placeholder="Email or Phone Number" value={contactInfo} onChange={(e) => setContactInfo(e.target.value)} required />
                        </div>
                        <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                            <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                                {editId ? 'Update Item' : 'Submit'}
                            </button>
                            {editId && (
                                <button type="button" onClick={clearForm} className="btn btn-secondary" style={{ flex: 1 }}>
                                    Cancel
                                </button>
                            )}
                        </div>
                    </form>
                </div>

                <div className="panel">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                        <h2 className="panel-title" style={{ marginBottom: 0 }}>All Items</h2>
                        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.5rem' }}>
                            <input 
                                type="text" 
                                className="form-input" 
                                placeholder="Search by name or type..." 
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                style={{ margin: 0, minWidth: '250px' }}
                            />
                            <button type="submit" className="btn btn-primary" style={{ padding: '0.5rem 1rem' }}>
                                <Search size={18} />
                            </button>
                            {searchQuery && (
                                <button type="button" className="btn btn-secondary" onClick={() => { setSearchQuery(''); fetchItems(); }}>
                                    Clear
                                </button>
                            )}
                        </form>
                    </div>
                    
                    <div className="expense-list">
                        {items.length === 0 ? (
                            <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem 0' }}>
                                No items reported yet.
                            </div>
                        ) : (
                            items.map(item => (
                                <div key={item._id} className="expense-item" style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                                        <div className="expense-title" style={{ fontSize: '1.2rem', fontWeight: 600 }}>{item.itemName}</div>
                                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                            <span className={`badge ${item.type === 'Lost' ? 'bg-danger' : 'bg-success'}`} style={{ backgroundColor: item.type === 'Lost' ? '#ff4d4f' : '#52c41a', color: 'white', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.85rem', fontWeight: 600 }}>
                                                {item.type}
                                            </span>
                                            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                                {new Date(item.date).toLocaleDateString()}
                                            </span>
                                        </div>
                                    </div>
                                    <div style={{ color: 'var(--text-color)', marginBottom: '1rem', fontSize: '0.95rem', lineHeight: '1.5' }}>
                                        {item.description}
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                                        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                                            <span><strong>Location:</strong> {item.location}</span>
                                            <span><strong>Contact:</strong> {item.contactInfo}</span>
                                            <span><strong>Reported by:</strong> {item.userId?.name || 'Unknown'}</span>
                                        </div>
                                        {user && user.id === (item.userId?._id || item.userId) && (
                                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                                <button onClick={() => handleEdit(item)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary)', padding: '0.25rem' }}>
                                                    <Edit2 size={18} />
                                                </button>
                                                <button onClick={() => handleDelete(item._id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ff4d4f', padding: '0.25rem' }}>
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Dashboard;
