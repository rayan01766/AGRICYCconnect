import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-[80vh] flex flex-col justify-center items-center text-center">
      <h1 className="text-5xl font-bold mb-6 text-green-800">
        Welcome to AgriCycle Connect
      </h1>
      <p className="text-xl text-gray-700 mb-8 max-w-2xl">
        Connecting farmers directly with companies to responsibly manage and recycle agricultural waste.
        Turn waste into value.
      </p>
      <div className="space-x-4">
        <Link
          href="/signup"
          className="bg-green-600 text-white px-8 py-3 rounded-full text-lg hover:bg-green-700 transition"
        >
          Get Started
        </Link>
        <Link
          href="/login"
          className="bg-white text-green-600 border-2 border-green-600 px-8 py-3 rounded-full text-lg hover:bg-green-50 transition"
        >
          Login
        </Link>
      </div>

      <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl">
        <div className="p-6 bg-white rounded shadow text-black">
          <h3 className="text-xl font-bold mb-2">For Farmers</h3>
          <p>List your agricultural waste easily and connect with verified buyers/recyclers.</p>
        </div>
        <div className="p-6 bg-white rounded shadow text-black">
          <h3 className="text-xl font-bold mb-2">For Companies</h3>
          <p>Source raw materials efficiently from a wide network of farmers.</p>
        </div>
        <div className="p-6 bg-white rounded shadow text-black">
          <h3 className="text-xl font-bold mb-2">Eco-Friendly</h3>
          <p>Reduce landfill waste and promote a circular economy.</p>
        </div>
      </div>
    </div>
  );
}
