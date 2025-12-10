'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import Link from 'next/link';

interface Listing {
    id: number;
    type: string;
    quantity: string;
    price: string;
    location: string;
    farmer_name: string;
    image_url: string;
}

export default function CompanyDashboard() {
    const [listings, setListings] = useState<Listing[]>([]);

    useEffect(() => {
        const fetchListings = async () => {
            try {
                const res = await api.get('/waste');
                setListings(res.data);
            } catch (err) {
                console.error(err);
            }
        };
        fetchListings();
    }, []);

    return (
        <div className="p-6">
            <h1 className="text-3xl font-bold mb-6 text-green-800">Available Waste Listings</h1>
            <div className="grid md:grid-cols-3 gap-6">
                {listings.map((listing) => (
                    <div key={listing.id} className="bg-white p-4 rounded shadow hover:shadow-lg transition">
                        {listing.image_url && (
                            <img
                                src={`${process.env.NEXT_PUBLIC_API_URL?.replace('/api', '')}${listing.image_url}`}
                                alt={listing.type}
                                className="w-full h-48 object-cover rounded mb-4"
                            />
                        )}
                        <h3 className="font-bold text-xl mb-2 text-black">{listing.type}</h3>
                        <p className="text-gray-600">Quantity: {listing.quantity}</p>
                        <p className="text-gray-600">Price: ₹{listing.price}</p>
                        <p className="text-gray-600">Location: {listing.location}</p>
                        <p className="text-sm text-gray-500 mt-2">By: {listing.farmer_name}</p>
                        <Link
                            href={`/listing/${listing.id}`}
                            className="block mt-4 text-center bg-green-600 text-white py-2 rounded hover:bg-green-700"
                        >
                            View Details
                        </Link>
                    </div>
                ))}
            </div>
            {listings.length === 0 && <p className="text-gray-500 text-center">No approved listings available.</p>}
        </div>
    );
}
