import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Calendar, Clock, Loader2, MapPin, X } from 'lucide-react';
import {
  BookingItem,
  createBookingApi,
  getAddressesApi,
  getSlotAvailabilityApi,
  ProviderItem,
  ProviderService,
} from '../../services/marketplace';
import { useAuth } from '../../context/AuthContext';
import { BHOPAL_LOCALITIES, SUPPORTED_CITIES } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { PaymentModal } from '../payment/PaymentModal';

interface BookingModalProps {
  provider: ProviderItem;
  services?: ProviderService[];
  onClose: () => void;
  onSuccess?: (booking: BookingItem) => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  provider,
  services = [],
  onClose,
  onSuccess,
}) => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const [selectedServiceId, setSelectedServiceId] = useState<string>(services[0]?._id || '');
  const [scheduledDate, setScheduledDate] = useState<string>(tomorrow);
  const [timeSlot, setTimeSlot] = useState<string>('');
  const [selectedAddressId, setSelectedAddressId] = useState<string>('new');
  const [addressForm, setAddressForm] = useState({
    label: 'Home',
    fullAddress: '',
    landmark: '',
    locality: provider.serviceAreas[0] || BHOPAL_LOCALITIES[0],
    city: provider.city || 'Bhopal',
    state: 'Madhya Pradesh',
    pincode: '',
  });
  const [requirements, setRequirements] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdBooking, setCreatedBooking] = useState<BookingItem | null>(null);

  const { data: savedAddresses = [] } = useQuery({
    queryKey: ['addresses'],
    queryFn: getAddressesApi,
    enabled: Boolean(user),
  });

  useEffect(() => {
    if (savedAddresses.length > 0 && selectedAddressId === 'new') {
      const def = savedAddresses.find((a) => a.isDefault) || savedAddresses[0];
      setSelectedAddressId(def._id);
    }
  }, [savedAddresses, selectedAddressId]);

  const { data: slotData, isLoading: loadingSlots } = useQuery({
    queryKey: ['slot-availability', provider._id, scheduledDate],
    queryFn: () => getSlotAvailabilityApi(provider._id, scheduledDate),
    enabled: Boolean(provider._id && scheduledDate),
  });

  useEffect(() => {
    if (slotData?.availableSlots?.length && !slotData.availableSlots.includes(timeSlot)) {
      setTimeSlot(slotData.availableSlots[0]);
    } else if (slotData && slotData.availableSlots.length === 0) {
      setTimeSlot('');
    }
  }, [slotData, timeSlot]);

  const activeService = services.find((s) => s._id === selectedServiceId);
  const estimatedPrice = activeService ? activeService.price : provider.basePrice;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Please log in as a customer to complete your booking.', 'info');
      navigate('/login');
      return;
    }
    if (user.role !== 'customer') {
      showToast('Please use a customer account to book services.', 'error');
      return;
    }
    if (!timeSlot) {
      showToast('Please select an available time slot.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const payload =
        selectedAddressId !== 'new'
          ? {
              providerId: provider._id,
              serviceId: selectedServiceId || undefined,
              scheduledDate,
              timeSlot,
              addressId: selectedAddressId,
              requirements,
            }
          : {
              providerId: provider._id,
              serviceId: selectedServiceId || undefined,
              scheduledDate,
              timeSlot,
              address: addressForm,
              requirements,
            };

      const booking = await createBookingApi(payload);
      showToast(`Booking ${booking.bookingCode} created!`, 'success');
      setCreatedBooking(booking);
      if (onSuccess) onSuccess(booking);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to create booking.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdBooking) {
    return (
      <PaymentModal
        bookingId={createdBooking._id}
        bookingCode={createdBooking.bookingCode}
        amount={createdBooking.finalPrice}
        serviceTitle={createdBooking.serviceTitle}
        onClose={() => {
          onClose();
          navigate('/dashboard');
        }}
        onSuccess={() => {
          onClose();
          navigate('/dashboard');
        }}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 my-8 overflow-hidden">
        <div className="px-6 py-4 bg-brand-800 text-white flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold">Book {provider.userId?.fullName || provider.profession}</h3>
            <p className="text-xs text-blue-100">
              {provider.profession} • {provider.city}
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-white/80 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {services.length > 0 && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                Select Service Option
              </label>
              <select
                value={selectedServiceId}
                onChange={(e) => setSelectedServiceId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              >
                {services.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.title} — ₹{s.price} ({s.pricingUnit})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                <Calendar className="h-3.5 w-3.5 text-brand-700" />
                Preferred Date
              </label>
              <input
                type="date"
                required
                min={new Date().toISOString().slice(0, 10)}
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                <Clock className="h-3.5 w-3.5 text-teal-600" />
                Available Time Slots
              </label>
              {loadingSlots ? (
                <div className="py-2.5 text-xs text-slate-500 flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Checking slots...
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {(slotData?.configuredSlots || provider.availability.slots).map((slot) => {
                    const isBooked = slotData?.bookedSlots?.includes(slot);
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={isBooked}
                        onClick={() => setTimeSlot(slot)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
                          isBooked
                            ? 'bg-slate-100 text-slate-400 border-slate-200 line-through cursor-not-allowed'
                            : timeSlot === slot
                            ? 'bg-brand-700 text-white border-brand-700'
                            : 'bg-white text-slate-700 border-slate-300 hover:border-brand-500'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Address selection */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
              <MapPin className="h-3.5 w-3.5 text-teal-600" />
              Service Address
            </label>

            {savedAddresses.length > 0 && (
              <div className="space-y-2 mb-3">
                {savedAddresses.map((addr) => (
                  <label
                    key={addr._id}
                    className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer text-sm ${
                      selectedAddressId === addr._id
                        ? 'border-brand-600 bg-brand-50/50'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="savedAddress"
                      checked={selectedAddressId === addr._id}
                      onChange={() => setSelectedAddressId(addr._id)}
                      className="mt-1"
                    />
                    <div>
                      <span className="font-bold text-slate-900">{addr.label}</span>
                      <p className="text-xs text-slate-600">
                        {addr.fullAddress}, {addr.locality}, {addr.city} - {addr.pincode}
                      </p>
                    </div>
                  </label>
                ))}
                <label className="flex items-center gap-2 text-xs font-semibold text-brand-700 cursor-pointer">
                  <input
                    type="radio"
                    name="savedAddress"
                    checked={selectedAddressId === 'new'}
                    onChange={() => setSelectedAddressId('new')}
                  />
                  Enter a new address
                </label>
              </div>
            )}

            {selectedAddressId === 'new' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <input
                  type="text"
                  required
                  placeholder="House / Flat / Street Address"
                  value={addressForm.fullAddress}
                  onChange={(e) => setAddressForm({ ...addressForm, fullAddress: e.target.value })}
                  className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Locality (e.g., Arera Colony)"
                  value={addressForm.locality}
                  onChange={(e) => setAddressForm({ ...addressForm, locality: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <select
                  value={addressForm.city}
                  onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {SUPPORTED_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Landmark (optional)"
                  value={addressForm.landmark}
                  onChange={(e) => setAddressForm({ ...addressForm, landmark: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  pattern="\d{6}"
                  placeholder="6-digit Pincode (e.g., 462016)"
                  value={addressForm.pincode}
                  onChange={(e) => setAddressForm({ ...addressForm, pincode: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
              Service Requirements / Notes
            </label>
            <textarea
              rows={2}
              placeholder="Describe the issue or specific instructions..."
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>

          <div className="bg-brand-50 rounded-xl p-4 flex items-center justify-between border border-brand-100">
            <div>
              <p className="text-xs font-semibold text-brand-800">Estimated Service Fee</p>
              <p className="text-[11px] text-slate-600">Pay securely online after confirming</p>
            </div>
            <span className="text-2xl font-extrabold text-brand-900">₹{estimatedPrice}</span>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !timeSlot}
              className="flex-1 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Confirming...
                </>
              ) : (
                'Confirm Booking'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
