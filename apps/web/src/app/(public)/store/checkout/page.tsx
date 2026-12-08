'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/layout/Footer';
import { getClientToken, getSavedUserProfile } from '@/lib/auth';
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  MapPin,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Banknote,
  ArrowLeft,
} from 'lucide-react';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://pujaconnect-api-he9b.onrender.com/api/v1';

declare global {
  interface Window {
    Razorpay: any;
  }
}

export default function StoreCheckoutPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [cart, setCart] = useState<any>(null);
  const [addresses, setAddresses] = useState<any[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrForm, setAddrForm] = useState({
    fullName: '',
    phoneNumber: '',
    addressLine1: '',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411001',
  });
  const [paymentMode, setPaymentMode] = useState<'RAZORPAY' | 'CASH'>('RAZORPAY');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<any | null>(null);

  const loadCartAndAddresses = useCallback(async (authToken: string) => {
    try {
      setLoading(true);
      const [cRes, aRes] = await Promise.all([
        fetch(`${API_BASE_URL}/cart`, { headers: { Authorization: `Bearer ${authToken}` } }),
        fetch(`${API_BASE_URL}/addresses`, { headers: { Authorization: `Bearer ${authToken}` } }),
      ]);
      if (cRes.ok) {
        const cj = await cRes.json();
        setCart(cj.data || cj);
      }
      if (aRes.ok) {
        const aj = await aRes.json();
        const list = Array.isArray(aj) ? aj : aj.data || [];
        setAddresses(list);
        if (list.length > 0) setSelectedAddressId(list[0].id);
        else setShowAddrForm(true);
      }
    } catch (e) {
      console.error('Error loading checkout:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = getClientToken();
    const u = getSavedUserProfile();
    if (!t || !u) {
      router.push('/customer/login');
      return;
    }
    setToken(t);
    setUser(u);
    loadCartAndAddresses(t);
  }, [router, loadCartAndAddresses]);

  const handleUpdateQty = async (itemId: string, qty: number) => {
    if (!token) return;
    try {
      setError(null);
      const res = await fetch(`${API_BASE_URL}/cart/items/${itemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ quantity: qty }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || 'Unable to update quantity.');
      setCart(json.data || json);
    } catch (e: any) {
      setError(e.message || 'Could not update cart item.');
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    if (!token) return;
    const res = await fetch(`${API_BASE_URL}/cart/items/${itemId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const json = await res.json();
      setCart(json.data || json);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      setError(null);
      const res = await fetch(`${API_BASE_URL}/addresses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...addrForm, isDefault: true }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || 'Failed to save address.');
      const created = json.data || json;
      setAddresses((prev) => [created, ...prev]);
      setSelectedAddressId(created.id);
      setShowAddrForm(false);
    } catch (e: any) {
      setError(e.message || 'Could not save address.');
    }
  };

  const loadRazorpayScript = (): Promise<boolean> =>
    new Promise((resolve) => {
      if (typeof window !== 'undefined' && window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handlePlaceOrder = async () => {
    if (!token || !selectedAddressId) {
      setError('Please select or save a delivery address before placing your order.');
      return;
    }

    try {
      setProcessing(true);
      setError(null);

      // 1. Server creates Order from real backend Cart (validating stock & calculating prices)
      const orderRes = await fetch(`${API_BASE_URL}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          shippingAddressId: selectedAddressId,
          paymentDetails: { method: paymentMode, deferVerification: paymentMode === 'RAZORPAY' },
        }),
      });
      const orderJson = await orderRes.json().catch(() => ({}));
      if (!orderRes.ok) throw new Error(orderJson.message || 'Order creation failed.');
      const order = orderJson.data || orderJson;

      if (paymentMode === 'CASH') {
        setConfirmedOrder({ orderNumber: order.orderNumber, paymentStatus: 'PENDING (COD)', totalAmount: order.totalAmount });
        await loadCartAndAddresses(token);
        return;
      }

      // 2. Create real Razorpay payment order
      const rzpRes = await fetch(`${API_BASE_URL}/payments/orders/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ orderId: order.id }),
      });
      const rzpJson = await rzpRes.json().catch(() => ({}));
      if (!rzpRes.ok) throw new Error(rzpJson.message || 'Could not initialize Razorpay checkout.');
      const rzpPayload = rzpJson.data || rzpJson;

      const scriptOk = await loadRazorpayScript();
      if (!scriptOk) throw new Error('Razorpay payment SDK failed to load. Please retry.');

      const options = {
        key: rzpPayload.razorpayKeyId,
        amount: rzpPayload.amount,
        currency: rzpPayload.currency || 'INR',
        name: 'DevSutra Spiritual Store',
        description: `Order #${order.orderNumber}`,
        order_id: rzpPayload.razorpayOrderId,
        prefill: {
          email: user?.email || '',
          contact: user?.phoneNumber || '',
        },
        handler: async (response: any) => {
          try {
            const verifyRes = await fetch(`${API_BASE_URL}/payments/orders/verify`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({
                orderId: order.id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            const verifyJson = await verifyRes.json().catch(() => ({}));
            if (!verifyRes.ok) throw new Error(verifyJson.message || 'Payment verification failed.');
            setConfirmedOrder({
              orderNumber: order.orderNumber,
              paymentStatus: 'VERIFIED & PAID',
              totalAmount: order.totalAmount,
              razorpayPaymentId: response.razorpay_payment_id,
            });
            await loadCartAndAddresses(token);
          } catch (vErr: any) {
            setError(vErr.message || 'Razorpay signature verification failed.');
          }
        },
        modal: {
          ondismiss: () => {
            setError('Payment window was closed before completion. Your order remains unpaid.');
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp: any) => {
        setError(resp?.error?.description || 'Razorpay payment failed. Please try again.');
      });
      rzp.open();
    } catch (e: any) {
      setError(e.message || 'Checkout failed.');
    } finally {
      setProcessing(false);
    }
  };

  const items: any[] = cart?.items || [];

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-brown">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/store" className="inline-flex items-center gap-1.5 text-xs font-semibold text-maroon hover:underline">
            <ArrowLeft className="w-4 h-4" /> Continue Shopping
          </Link>
          <Link href="/customer/orders" className="text-xs font-bold text-maroon hover:underline">
            View My Orders →
          </Link>
        </div>

        {error && (
          <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {confirmedOrder ? (
          <div className="bg-white rounded-3xl p-8 border border-emerald-200 shadow-sacred max-w-xl mx-auto text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <h1 className="text-2xl font-heading font-bold text-brown">Order Confirmed!</h1>
            <p className="text-xs text-brown/75">
              Order Number: <strong className="font-mono text-maroon">#{confirmedOrder.orderNumber}</strong>
            </p>
            <p className="text-xs text-brown/75">
              Status: <strong>{confirmedOrder.paymentStatus}</strong> • Total: <strong>₹{Number(confirmedOrder.totalAmount).toLocaleString('en-IN')}</strong>
            </p>
            <div className="pt-2 flex justify-center gap-3">
              <Link href="/customer/orders" className="px-5 py-2.5 rounded-xl bg-maroon text-ivory text-xs font-bold">
                View Order History
              </Link>
              <Link href="/store" className="px-5 py-2.5 rounded-xl border border-beige text-xs font-bold">
                Back to Store
              </Link>
            </div>
          </div>
        ) : loading ? (
          <div className="py-16 text-center text-xs text-brown/60">
            <Loader2 className="w-7 h-7 animate-spin text-maroon mx-auto mb-2" />
            Loading your persistent cart...
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 border border-beige text-center space-y-3">
            <ShoppingBag className="w-10 h-10 mx-auto text-gold-600" />
            <h1 className="text-xl font-heading font-bold text-brown">Your Cart is Empty</h1>
            <p className="text-xs text-brown/65">Explore Rashi Gemstones, Rudraksha, and Puja Kits to add items.</p>
            <Link href="/store" className="inline-block px-5 py-2.5 rounded-xl bg-maroon text-ivory text-xs font-bold">
              Browse DevSutra Store
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-5">
              {/* Cart Items */}
              <div className="bg-white rounded-2xl p-5 border border-beige space-y-4">
                <h2 className="font-heading font-bold text-base text-brown">Cart Items ({cart?.totalItems || items.length})</h2>
                <div className="divide-y divide-beige/70">
                  {items.map((item) => {
                    const unitPrice = Number(
                      item.variant?.discountPrice ?? item.variant?.price ?? item.product?.discountPrice ?? item.product?.price ?? 0,
                    );
                    const img = !item.product?.awaitingImage && item.product?.images?.[0] ? item.product.images[0] : null;
                    return (
                      <div key={item.id} className="py-3.5 flex items-center gap-4">
                        <div className="w-16 h-16 rounded-xl bg-ivory border border-beige overflow-hidden flex items-center justify-center shrink-0">
                          {img ? <img src={img} alt={item.product?.name} className="w-full h-full object-cover" /> : <ShoppingBag className="w-5 h-5 text-gold-600" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <Link href={`/store/${item.product?.slug}`} className="font-bold text-xs text-brown hover:text-maroon line-clamp-1">
                            {item.product?.name}
                          </Link>
                          {item.variant && (
                            <p className="text-[11px] font-semibold text-amber-800">Weight Variant: {item.variant.name}</p>
                          )}
                          <p className="text-xs font-bold text-maroon mt-0.5">₹{unitPrice.toLocaleString('en-IN')} × {item.quantity}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button onClick={() => handleUpdateQty(item.id, item.quantity - 1)} className="p-1.5 rounded-lg border border-beige hover:bg-ivory cursor-pointer">
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-bold w-5 text-center">{item.quantity}</span>
                          <button onClick={() => handleUpdateQty(item.id, item.quantity + 1)} className="p-1.5 rounded-lg border border-beige hover:bg-ivory cursor-pointer">
                            <Plus className="w-3 h-3" />
                          </button>
                          <button onClick={() => handleRemoveItem(item.id)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Delivery Address */}
              <div className="bg-white rounded-2xl p-5 border border-beige space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading font-bold text-base text-brown flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-maroon" /> Delivery Address
                  </h2>
                  <button onClick={() => setShowAddrForm(!showAddrForm)} className="text-xs font-bold text-maroon hover:underline cursor-pointer">
                    {showAddrForm ? 'Cancel' : '+ Add New Address'}
                  </button>
                </div>

                {showAddrForm ? (
                  <form onSubmit={handleSaveAddress} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <input required placeholder="Full Name" value={addrForm.fullName} onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })} className="p-2.5 border border-beige rounded-xl" />
                    <input required placeholder="Phone Number" value={addrForm.phoneNumber} onChange={(e) => setAddrForm({ ...addrForm, phoneNumber: e.target.value })} className="p-2.5 border border-beige rounded-xl" />
                    <input required placeholder="Address Line" value={addrForm.addressLine1} onChange={(e) => setAddrForm({ ...addrForm, addressLine1: e.target.value })} className="p-2.5 border border-beige rounded-xl sm:col-span-2" />
                    <input required placeholder="City" value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} className="p-2.5 border border-beige rounded-xl" />
                    <input required placeholder="Pincode" value={addrForm.pincode} onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })} className="p-2.5 border border-beige rounded-xl" />
                    <button type="submit" className="sm:col-span-2 py-2.5 rounded-xl bg-maroon text-ivory font-bold cursor-pointer">
                      Save Address
                    </button>
                  </form>
                ) : (
                  <div className="space-y-2">
                    {addresses.map((a) => (
                      <label
                        key={a.id}
                        className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer text-xs ${
                          selectedAddressId === a.id ? 'border-maroon bg-maroon/5' : 'border-beige'
                        }`}
                      >
                        <input
                          type="radio"
                          checked={selectedAddressId === a.id}
                          onChange={() => setSelectedAddressId(a.id)}
                          className="mt-0.5"
                        />
                        <div>
                          <div className="font-bold">{a.fullName} • {a.phoneNumber}</div>
                          <div className="text-brown/70">{a.addressLine1}, {a.city} - {a.pincode}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Order Summary & Payment Method */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-white rounded-2xl p-5 border border-beige space-y-4">
                <h2 className="font-heading font-bold text-base text-brown">Order Summary (Server-Verified)</h2>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between"><span className="text-brown/70">Subtotal</span><strong>₹{Number(cart?.subtotal || 0).toLocaleString('en-IN')}</strong></div>
                  <div className="flex justify-between"><span className="text-brown/70">GST</span><strong>₹{Number(cart?.gstAmount || 0).toLocaleString('en-IN')}</strong></div>
                  <div className="flex justify-between"><span className="text-brown/70">Shipping</span><strong>{Number(cart?.shippingFee || 0) === 0 && Number(cart?.subtotal || 0) >= 999 ? 'FREE' : `₹${Number(cart?.shippingFee || 79).toLocaleString('en-IN')}`}</strong></div>
                  <div className="border-t border-beige pt-2 flex justify-between text-base font-bold text-maroon">
                    <span>Total Payable</span>
                    <span>₹{Number(cart?.totalAmount || cart?.subtotal || 0).toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-beige text-xs">
                  <p className="font-bold text-brown">Payment Method</p>
                  <button
                    type="button"
                    onClick={() => setPaymentMode('RAZORPAY')}
                    className={`w-full p-3 rounded-xl border flex items-center gap-2.5 cursor-pointer ${
                      paymentMode === 'RAZORPAY' ? 'border-maroon bg-maroon/5 font-bold' : 'border-beige'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 text-maroon" /> Pay Online via Razorpay (UPI / Cards / NetBanking)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMode('CASH')}
                    className={`w-full p-3 rounded-xl border flex items-center gap-2.5 cursor-pointer ${
                      paymentMode === 'CASH' ? 'border-maroon bg-maroon/5 font-bold' : 'border-beige'
                    }`}
                  >
                    <Banknote className="w-4 h-4 text-emerald-700" /> Cash on Delivery
                  </button>
                </div>

                <button
                  type="button"
                  disabled={processing || !selectedAddressId}
                  onClick={handlePlaceOrder}
                  className="w-full py-3.5 rounded-xl bg-maroon text-ivory hover:bg-maroon-800 font-bold text-xs flex items-center justify-center gap-2 shadow-md transition disabled:opacity-45 cursor-pointer"
                >
                  {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4 text-gold-300" />}
                  <span>{paymentMode === 'RAZORPAY' ? 'Proceed to Razorpay Payment' : 'Confirm COD Order'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
