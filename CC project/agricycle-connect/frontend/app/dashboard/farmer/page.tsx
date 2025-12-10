'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useRouter } from 'next/navigation';

interface Listing {
    id: number;
    type: string;
    quantity: string;
    price: string;
    status: string;
    image_url: string;
}

export default function FarmerDashboard() {
    const [listings, setListings] = useState<Listing[]>([]);
    const [formData, setFormData] = useState({
        type: '',
        quantity: '',
        price: '',
        location: '',
    });
    const [image, setImage] = useState<File | null>(null);
    const router = useRouter();

    useEffect(() => {
        fetchListings();
    }, []);

    const fetchListings = async () => {
        try {
            const res = await api.get('/waste/my');
            setListings(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const data = new FormData();
        data.append('type', formData.type);
        data.append('quantity', formData.quantity);
        data.append('price', formData.price);
        data.append('location', formData.location);
        if (image) {
            data.append('image', image);
        }

        try {
            await api.post('/waste', data, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            fetchListings();
            setFormData({ type: '', quantity: '', price: '', location: '' });
            setImage(null);
        } catch (err) {
            console.error(err);
            alert('Failed to create listing');
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('Are you sure?')) return;
        try {
            await api.delete(`/waste/${id}`);
            fetchListings();
        } catch (err) {
            console.error(err);
            alert('Failed to delete');
        }
    };

    return (
        <div className="p-6">
            <h1 className="text-3xl font-bold mb-6 text-green-800">Farmer Dashboard</h1>

            <div className="grid md:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded shadow">
                    <h2 className="text-xl font-bold mb-4 text-black">Add New Waste Listing</h2>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <input
                            type="text"
                            placeholder="Type (e.g., Organic, Plastic)"
                            className="w-full border p-2 rounded text-black"
                            value={formData.type}
                            onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                            required
                        />
                        <input
                            type="text"
                            placeholder="Quantity (e.g., 10kg)"
                            className="w-full border p-2 rounded text-black"
                            value={formData.quantity}
                            onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                            required
                        />
                        <input
                            type="number"
                            placeholder="Price (INR)"
                            className="w-full border p-2 rounded text-black"
                            value={formData.price}
                            onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                            required
                        />
                        <input
                            type="text"
                            placeholder="Location"
                            className="w-full border p-2 rounded text-black"
                            value={formData.location}
                            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                            required
                        />
                        <input
                            type="file"
                            onChange={(e) => setImage(e.target.files?.[0] || null)}
                            className="w-full text-black"
                        />
                        <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 w-full">
                            Post Listing
                        </button>
                    </form>
                </div>

                <div>
                    <h2 className="text-xl font-bold mb-4 text-black">My Listings</h2>
                    <div className="space-y-4">
                        {listings.map((listing) => (
                            <div key={listing.id} className="border p-4 rounded bg-white shadow flex justify-between items-center">
                                <div>
                                    <h3 className="font-bold text-lg text-black">{listing.type}</h3>
                                    <p className="text-gray-600">{listing.quantity} - ₹{listing.price}</p>
                                    <span className={`text-sm px-2 py-1 rounded ${listing.status === 'approved' ? 'bg-green-100 text-green-800' :
                                            listing.status === 'rejected' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'
                                        }`}>
                                        {listing.status}
                                    </span>
                                </div>
                                <button
                                    onClick={() => handleDelete(listing.id)}
                                    className="text-red-600 hover:text-red-800"
                                >
                                    Delete
                                </button>
                            </div>
                        ))}
                        {listings.length === 0 && <p className="text-gray-500">No listings yet.</p>}
                    </div>
                </div>
            </div>
        </div>
    );
}
