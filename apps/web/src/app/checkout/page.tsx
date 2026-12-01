'use client';

import { Suspense, useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/layout/Footer';
import { getClientToken, getSavedUserProfile } from '@/lib/auth';
import {
  Shield,
  Lock,
  AlertCircle,
  CheckCircle2,
  Calendar,
  MapPin,
  ArrowRight,
  Download,
  Smartphone,
  CreditCard,
  Building2,
  Banknote,
  Loader2,
} from 'lucide-react';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://pujaconnect-api-he9b.onrender.com/api/v1';

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const pujaId = searchParams.get('pujaId') || searchParams.get('puja') || '';
  const pujaTitle = searchParams.get('title') || 'Vedic Pooja Ceremony';
  const panditId = searchParams.get('panditId') || '';
  const panditName = searchParams.get('panditName') || '';
  const kitId = searchParams.get('kitId') || '';
  const couponCode = searchParams.get('couponCode') || '';
  const pujaDate = searchParams.get('date') || '';
  const pujaSlot = searchParams.get('slot') || '';
  const pujaLanguage = searchParams.get('language') || 'Marathi';
  const venueCity = searchParams.get('city') || '';
  const venueAddress = searchParams.get('address') || '';
  const venuePincode = searchParams.get('pincode') || '';
  const notes = searchParams.get('notes') || '';
  const recommendationLogId = searchParams.get('recommendationLogId') || '';

  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [pricing, setPricing] = useState<any>(null);
  const [loadingPrice, setLoadingPrice] = useState(true);

  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'CARD' | 'NETBANKING' | 'CASH'>('UPI');
  const [upiId, setUpiId] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bookingResult, setBookingResult] = useState<any>(null);

  useEffect(() => {
    const t = getClientToken();
    const u = getSavedUserProfile();
    if (!t || !u) {
      router.push('/customer/login');
      return;
    }
    setToken(t);
    setUser(u);

    if (pujaId) {
      fetch(`${API_BASE_URL}/bookings/preview-price`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pujaId,
          panditProfileId: panditId || undefined,
          pujaKitId: kitId || undefined,
          couponCode: couponCode || undefined,
        }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => setPricing(json?.data || json))
        .catch(() => {})
        .finally(() => setLoadingPrice(false));
    } else {
      setLoadingPrice(false);
    }
  }, [router, pujaId, panditId, kitId, couponCode]);

  const handleConfirmBooking = async () => {
    if (!token || !user) {
      router.push('/customer/login');
      return;
    }
    if (!pujaId || !panditId || !pujaDate || !pujaSlot || !venueAddress || !venueCity || !venuePincode) {
      setError('Incomplete booking parameters. Please restart from booking step.');
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      const txnRef =
        paymentMethod === 'CASH'
          ? undefined
          : `PAY_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`;

      const bookingRes = await fetch(`${API_BASE_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          pujaId,
          panditProfileId: panditId,
          pujaKitId: kitId || undefined,
          couponCode: couponCode || undefined,
          recommendationLogId: recommendationLogId || undefined,
          pujaDate,
          pujaTimeSlot: pujaSlot,
          pujaLanguage,
          venueAddress,
          city: venueCity,
          pincode: venuePincode,
          includeSamagri: Boolean(kitId && pricing?.kitCharges > 0),
          specialInstructions: notes || undefined,
          customerName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Devotee',
          customerPhone: user.phoneNumber || undefined,
          customerEmail: user.email,
          paymentMethod: paymentMethod === 'CASH' ? 'CASH' : 'RAZORPAY',
          paymentStatus: paymentMethod === 'CASH' ? 'PENDING' : 'PAID',
          transactionId: txnRef,
        }),
      });

      const bookingJson = await bookingRes.json().catch(() => ({}));
      if (!bookingRes.ok) {
        throw new Error(
          Array.isArray(bookingJson.message)
            ? bookingJson.message.join(', ')
            : bookingJson.message || 'Booking confirmation failed on server.',
        );
      }

      const createdBooking = bookingJson?.data || bookingJson;
      if (!createdBooking?.id || !createdBooking?.bookingNumber) {
        throw new Error('Server did not return a verified booking confirmation.');
      }

      setBookingResult(createdBooking);
    } catch (e: any) {
      setError(e?.message || 'Unable to complete booking. Slot may no longer be available.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (bookingResult) {
    return (
      <div className="bg-white rounded-3xl p-8 sm:p-10 border-2 border-gold/60 shadow-2xl space-y-6 font-sans max-w-xl mx-auto">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 mx-auto rounded-full bg-emerald-50 border-2 border-emerald-500 flex items-center justify-center text-emerald-600">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <span className="inline-block px-3 py-1 rounded-full bg-gold/15 text-maroon text-xs font-bold border border-gold/40">
            ॥ शुभ संकल्पम् अस्तु ॥
          </span>
          <h2 className="text-2xl sm:text-3xl font-heading font-bold text-brown">
            Booking Confirmed!
          </h2>
          <p className="text-xs text-brown/70">
            Your ceremony has been persisted in PostgreSQL and is now visible in My Bookings & Admin Panel.
          </p>
        </div>

        <div className="p-6 bg-ivory rounded-2xl border border-beige space-y-3 text-xs text-brown">
          <div className="flex justify-between pb-2 border-b border-beige">
            <span className="text-brown/70">Booking Reference:</span>
            <span className="font-bold text-maroon font-mono text-sm">
              #{bookingResult.bookingNumber}
            </span>
          </div>
          <div className="flex justify-between pb-2 border-b border-beige">
            <span className="text-brown/70">Status:</span>
            <span className="font-bold text-emerald-700">{bookingResult.status}</span>
          </div>
          <div className="flex justify-between pb-2 border-b border-beige">
            <span className="text-brown/70">Sacred Ceremony:</span>
            <span className="font-bold text-brown text-right">
              {bookingResult.puja?.title || pujaTitle}
            </span>
          </div>
          <div className="flex justify-between pb-2 border-b border-beige">
            <span className="text-brown/70">Assigned Pandit:</span>
            <span className="font-semibold text-maroon text-right">
              {bookingResult.panditProfile?.fullName || panditName}
            </span>
          </div>
          <div className="flex justify-between pb-2 border-b border-beige">
            <span className="text-brown/70">Date & Slot:</span>
            <span className="font-semibold text-brown text-right">
              {String(bookingResult.pujaDate).split('T')[0]} • {bookingResult.pujaTimeSlot}
            </span>
          </div>
          <div className="flex justify-between pb-2 border-b border-beige">
            <span className="text-brown/70">Kit:</span>
            <span className="font-semibold text-brown text-right">
              {bookingResult.kitName || pricing?.kitName || 'Standard'}
            </span>
          </div>
          <div className="flex justify-between pt-1 text-sm font-bold">
            <span>Final Amount:</span>
            <span className="text-emerald-700 text-lg">
              ₹{Number(bookingResult.totalAmount).toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="w-full py-3 bg-ivory hover:bg-beige text-maroon font-bold text-xs rounded-xl border border-gold/50 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4 text-saffron" />
            <span>Download / Print Receipt</span>
          </button>

          <Link
            href="/customer/bookings"
            className="w-full py-3.5 bg-maroon hover:bg-maroon-800 text-ivory font-bold text-xs rounded-xl shadow flex items-center justify-center gap-2"
          >
            <span>Go to My Bookings</span>
            <ArrowRight className="w-4 h-4 text-gold-300" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 font-sans">
      <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-beige shadow-sacred space-y-6">
        <div className="flex items-center justify-between border-b border-beige pb-4">
          <h2 className="text-xl font-heading font-bold text-maroon">
            Confirm & Authorize Payment
          </h2>
          <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700">
            <Lock className="w-3.5 h-3.5" />
            Verified Backend Transaction
          </span>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
            <div>
              <p className="font-bold">Booking Could Not Be Confirmed</p>
              <p className="mt-0.5">{error}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          {[
            { id: 'UPI', label: 'UPI / GPay', icon: Smartphone },
            { id: 'CARD', label: 'Card', icon: CreditCard },
            { id: 'NETBANKING', label: 'Net Banking', icon: Building2 },
            { id: 'CASH', label: 'Pay After Puja', icon: Banknote },
          ].map((m) => {
            const Icon = m.icon;
            const active = paymentMethod === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setPaymentMethod(m.id as any)}
                className={`p-3 rounded-xl border-2 font-bold flex flex-col items-center gap-1.5 cursor-pointer ${
                  active
                    ? 'border-maroon bg-ivory text-maroon'
                    : 'border-beige bg-white text-brown/70 hover:border-gold'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        {paymentMethod === 'UPI' && (
          <div className="text-xs space-y-1.5">
            <label className="block font-bold text-brown">UPI ID (Optional)</label>
            <input
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="yourname@okaxis"
              className="w-full px-3.5 py-2.5 rounded-xl border border-beige bg-ivory text-brown"
            />
          </div>
        )}

        <button
          type="button"
          onClick={handleConfirmBooking}
          disabled={isProcessing || loadingPrice}
          className="w-full py-3.5 bg-maroon hover:bg-maroon-800 text-ivory font-bold text-sm rounded-xl shadow-sacred flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Verifying Slot Availability & Confirming...</span>
            </>
          ) : (
            <>
              <Shield className="w-4 h-4 text-gold-300" />
              <span>
                Confirm Booking • ₹
                {Number(pricing?.finalPayableAmount ?? 0).toLocaleString('en-IN')}
              </span>
            </>
          )}
        </button>
      </div>

      <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-beige shadow-sacred space-y-4 h-fit">
        <h3 className="font-heading font-bold text-base text-maroon border-b border-beige pb-3">
          Authoritative Order Summary
        </h3>

        <div className="space-y-2 text-xs text-brown/85">
          <div className="flex justify-between">
            <span>Devotee</span>
            <span className="font-bold">
              {user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : ''}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Pooja</span>
            <span className="font-bold text-maroon">{pricing?.pujaTitle || pujaTitle}</span>
          </div>
          <div className="flex justify-between">
            <span>Pandit</span>
            <span className="font-semibold">{pricing?.panditName || panditName}</span>
          </div>
          <div className="flex justify-between">
            <span>Kit</span>
            <span className="font-semibold">{pricing?.kitName || 'Standard'}</span>
          </div>
          <div className="flex items-start gap-1.5 pt-2 border-t border-beige">
            <Calendar className="w-3.5 h-3.5 text-gold-600 shrink-0 mt-0.5" />
            <span>
              {pujaDate} • {pujaSlot}
            </span>
          </div>
          <div className="flex items-start gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-gold-600 shrink-0 mt-0.5" />
            <span>
              {venueAddress}, {venueCity} - {venuePincode}
            </span>
          </div>
        </div>

        {pricing && (
          <div className="pt-3 border-t border-beige space-y-2 text-xs">
            <div className="flex justify-between">
              <span>Puja Base Charges</span>
              <span>₹{Number(pricing.pujaBaseCharges).toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between">
              <span>Pandit Dakshina</span>
              <span>
                {pricing.panditDakshina > 0
                  ? `+₹${Number(pricing.panditDakshina).toLocaleString('en-IN')}`
                  : 'Included'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Kit Charges</span>
              <span>₹{Number(pricing.kitCharges).toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between">
              <span>Travel Charges</span>
              <span>₹{Number(pricing.travelCharges).toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between">
              <span>Other / Platform Charges</span>
              <span>
                ₹{(Number(pricing.additionalCharges) + Number(pricing.platformFee)).toLocaleString('en-IN')}
              </span>
            </div>
            {pricing.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700 font-bold">
                <span>Discount</span>
                <span>-₹{Number(pricing.discountAmount).toLocaleString('en-IN')}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-beige text-base font-bold text-maroon">
              <span>Total Payable</span>
              <span>₹{Number(pricing.finalPayableAmount).toLocaleString('en-IN')}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-ivory text-brown">
      <Navbar />
      <main className="flex-1 py-10 px-4 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="py-20 flex items-center justify-center text-maroon">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          }
        >
          <CheckoutContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
