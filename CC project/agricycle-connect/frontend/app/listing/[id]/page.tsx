'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useParams } from 'next/navigation';

export default function ListingDetail() {
    const params = useParams();
    const [listing, setListing] = useState<any>(null);

    useEffect(() => {
        if (params.id) {
            api.get(`/waste/${params.id}`)
                .then(res => setListing(res.data))
                .catch(err => console.error(err));
        }
    }, [params.id]);

    if (!listing) return <div className="p-6">Loading...</div>;

    return (
        <div className="p-6 max-w-4xl mx-auto">
            <div className="bg-white rounded-lg shadow-lg overflow-hidden">
                {listing.image_url && (
                    <img
                        src={`${process.env.NEXT_PUBLIC_API_URL?.replace('/api', '')}${listing.image_url}`}
                        alt={listing.type}
                        className="w-full h-64 object-cover"
                    />
                )}
                <div className="p-6">
                    <h1 className="text-4xl font-bold mb-4 text-green-800">{listing.type}</h1>
                    <div className="grid grid-cols-2 gap-4 text-lg">
                        <p><strong>Quantity:</strong> {listing.quantity}</p>
                        <p><strong>Price:</strong> ₹{listing.price}</p>
                        <p><strong>Location:</strong> {listing.location}</p>
                        <p><strong>Status:</strong> {listing.status}</p>
                        <p><strong>Farmer:</strong> {listing.farmer_name}</p>
                        {listing.farmer_phone && <p><strong>Contact:</strong> {listing.farmer_phone}</p>}
                        {listing.farmer_email && <p><strong>Email:</strong> {listing.farmer_email}</p>}
                    </div>

                    <button
                        className="mt-8 bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 w-full md:w-auto"
                        onClick={() => alert('Contact feature coming soon!')}
                    >
                        Contact Farmer
                    </button>
                </div>
            </div>
        </div>
    );
}
