import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { createHostel, uploadImage } from '../api/api.js';
import { Building2, X, UploadCloud, MapPin, DollarSign, Image as ImageIcon, ArrowLeft, CheckCircle, Copy, Link2, ShieldCheck } from 'lucide-react';
import Map, { Marker, Layer } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import { MAPBOX_TOKEN, MAPBOX_SATELLITE_STYLE, OSM_FALLBACK_STYLE } from '../utils/mapConfig';
export default function AddHostelPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { universities, addHostel, refreshData } = useApp();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [useInviteLink, setUseInviteLink] = useState(true);
  const [generatedInviteUrl, setGeneratedInviteUrl] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [suggestions, setSuggestions] = useState<{ id: string; place_name: string; center: [number, number] }[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const [mapStyle, setMapStyle] = useState<string | object>(MAPBOX_SATELLITE_STYLE);

  const [formData, setFormData] = useState({
    name: '',
    universityId: universities.length > 0 ? universities[0].id : '',
    address: '',
    distance: '1.0km',
    priceRange: 'GH₵1000-2000',
    description: '',
    bankCode: '',
    accountNumber: '',
    managerFullName: '',
    managerEmail: '',
    managerPhone: '',
    managerPassword: '',
    managerGender: 'male',
    facilities: '',
    commissionType: 'split',
    platformFee: '',
    paymentPeriod: 'semester',
    lat: '' as string | number,
    lng: '' as string | number
  });

  const [mapLocation, setMapLocation] = useState<{ lat: number; lng: number } | null>(null);

  function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 10) / 10;
  }

  const handlePickLocation = useCallback((lat: number, lng: number) => {
    setMapLocation({ lat, lng });
    setFormData(prev => ({ ...prev, lat, lng }));
  }, []);

  // Auto-calculate distance when university or location pin changes
  useEffect(() => {
    if (mapLocation && formData.universityId) {
      const uni = universities.find(u => u.id === formData.universityId);
      if (uni && typeof uni.lat === 'number' && typeof uni.lng === 'number') {
        const d = calculateDistanceKm(uni.lat, uni.lng, mapLocation.lat, mapLocation.lng);
        setFormData(prev => ({ ...prev, distance: `${d} km` }));
      }
    }
  }, [mapLocation, formData.universityId, universities]);

  const handleMapClick = useCallback((e: any) => {
    if (e.lngLat) {
      const { lng, lat } = e.lngLat;
      handlePickLocation(lat, lng);
    }
  }, [handlePickLocation]);

  const handleLatChange = (val: string) => {
    setFormData(prev => ({ ...prev, lat: val }));
    const parsedLat = parseFloat(val);
    const parsedLng = parseFloat(formData.lng.toString());
    if (!isNaN(parsedLat) && !isNaN(parsedLng)) {
      setMapLocation({ lat: parsedLat, lng: parsedLng });
      mapRef.current?.flyTo({ center: [parsedLng, parsedLat], zoom: 16 });
    }
  };

  const handleLngChange = (val: string) => {
    setFormData(prev => ({ ...prev, lng: val }));
    const parsedLat = parseFloat(formData.lat.toString());
    const parsedLng = parseFloat(val);
    if (!isNaN(parsedLat) && !isNaN(parsedLng)) {
      setMapLocation({ lat: parsedLat, lng: parsedLng });
      mapRef.current?.flyTo({ center: [parsedLng, parsedLat], zoom: 16 });
    }
  };


  const mapContainerStyle = useMemo(
    () => ({
      width: '100%',
      height: '320px',
      borderRadius: '14px'
    }),
    []
  );

  const defaultCenter = useMemo(() => ({ lat: 5.6037, lng: -0.1870 }), []);
  const [initialCenter, setInitialCenter] = useState({ lat: 5.6037, lng: -0.1870 });

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setInitialCenter({ lat: latitude, lng: longitude });
          mapRef.current?.flyTo({ center: [longitude, latitude], zoom: 16, duration: 2000 });
        },
        (error) => {
          console.warn('Geolocation warning or permission denied:', error);
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    }
  }, []);

  const coordinatesMissing = mapLocation == null || formData.lat === '' || formData.lng === '';


  const [gallery, setGallery] = useState<{ file?: File, previewUrl: string, desc: string, isUploading: boolean, uploadedUrl?: string }[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);



  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      const newImages = files.map(file => ({
        file,
        previewUrl: URL.createObjectURL(file),
        desc: '',
        isUploading: true
      }));

      setGallery(prev => [...prev, ...newImages]);

      // Upload files sequentially or in parallel
      for (let i = 0; i < newImages.length; i++) {
        const item = newImages[i];
        try {
          const res = await uploadImage(item.file);
          if (res.status === 'success') {
            setGallery(prev => prev.map(g => g.previewUrl === item.previewUrl ? { ...g, uploadedUrl: res.url, isUploading: false } : g));
          } else {
            alert('Failed to upload image: ' + res.message);
            setGallery(prev => prev.filter(g => g.previewUrl !== item.previewUrl));
          }
        } catch (err) {
          alert('Network error while uploading');
          setGallery(prev => prev.filter(g => g.previewUrl !== item.previewUrl));
        }
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.universityId) {
      return alert('Name and University are required.');
    }

    if (coordinatesMissing) {
      return alert('Please select a location on the map to set Hostel coordinates (lat/lng).');
    }

    if (gallery.some(g => g.isUploading)) {
      return alert('Please wait for all images to finish uploading.');
    }

    setIsSubmitting(true);
    try {
      const galleryData = gallery.map(g => ({
        url: g.uploadedUrl || g.previewUrl,
        desc: g.desc
      }));

      const main_image = galleryData.length > 0 ? galleryData[0].url : undefined;

      const response: any = await createHostel({
        name: formData.name,
        university_id: formData.universityId,
        lat: formData.lat === '' ? undefined : Number(formData.lat),
        lng: formData.lng === '' ? undefined : Number(formData.lng),
        address: formData.address,
        description: formData.description,
        facilities: formData.facilities,
        distance_from_campus: formData.distance,
        price_range: formData.priceRange,
        main_image,
        gallery: galleryData,
        bank_code: useInviteLink ? '' : formData.bankCode,
        account_number: useInviteLink ? '' : formData.accountNumber,
        manager_full_name: formData.managerFullName,
        manager_email: formData.managerEmail,
        manager_phone: formData.managerPhone,
        manager_password: useInviteLink ? '' : formData.managerPassword,
        send_manager_invite: useInviteLink,
        manager_gender: formData.managerGender,
        commission_type: formData.commissionType,
        platform_fee: formData.commissionType === 'flat' ? parseFloat(formData.platformFee) || 0 : 0
      });

      if (response.status === 'success') {
        refreshData();
        if (response.invite_url) {
          setGeneratedInviteUrl(response.invite_url);
        } else {
          alert('Hostel created successfully!');
          navigate(-1);
        }
      } else {
        alert(response.message || 'Could not create hostel.');
      }
    } catch (error: any) {
      alert('Error: ' + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Fetch autocomplete suggestions from Mapbox with proximity bias instead of country lock
  const fetchSuggestions = useCallback(async (query: string) => {
    if (!query.trim() || query.trim().length < 2 || !MAPBOX_TOKEN) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    setIsSearching(true);
    try {
      // Use proximity bias toward center of Ghana (-1.0232, 7.9465) + broad types instead of country=gh lock
      const params = new URLSearchParams({
        access_token: MAPBOX_TOKEN,
        proximity: '-1.0232,7.9465',
        types: 'poi,address,place,neighborhood,locality,region',
        language: 'en',
        limit: '6',
      });
      const res = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?${params}`
      );
      const data = await res.json();
      if (data.features && data.features.length > 0) {
        setSuggestions(data.features.map((f: any) => ({
          id: f.id,
          place_name: f.place_name,
          center: f.center as [number, number],
        })));
        setShowSuggestions(true);
      } else {
        setSuggestions([]);
        setShowSuggestions(false);
      }
    } catch (error) {
      console.error('Autocomplete error:', error);
    } finally {
      setIsSearching(false);
    }
  }, []);

  const handleSearchInput = (val: string) => {
    setSearchQuery(val);
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => fetchSuggestions(val), 300);
  };

  const handleSelectSuggestion = (suggestion: { id: string; place_name: string; center: [number, number] }) => {
    const [lng, lat] = suggestion.center;
    setMapLocation({ lat, lng });
    setFormData(prev => ({ ...prev, lat: lat.toString(), lng: lng.toString() }));
    mapRef.current?.flyTo({ center: [lng, lat], zoom: 16, duration: 1500 });
    setSearchQuery(suggestion.place_name);
    setSuggestions([]);
    setShowSuggestions(false);
  };

  // Close suggestion dropdown when clicking outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </button>

        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="bg-amber-500 px-8 py-10 text-white">
            <h1 className="text-3xl font-bold flex items-center gap-3"><Building2 className="w-8 h-8" /> Add New Hostel</h1>
            <p className="mt-2 text-amber-100">Provide details and upload a beautiful gallery for the students.</p>
          </div>

          <form onSubmit={handleSubmit} className="p-8 space-y-8">
            {/* Basic Info */}
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-4">Basic Information</h2>

              {/* Location Picker */}
              <div className="mb-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-3">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">Hostel Location</h3>
                    <p className="text-sm text-gray-500">Search any place, street, or landmark — or click on the map to drop a pin.</p>
                  </div>
                  {/* Live Autocomplete Search */}
                  <div ref={searchContainerRef} className="relative w-full sm:w-80">
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type="text"
                          placeholder="Search location..."
                          value={searchQuery}
                          onChange={e => handleSearchInput(e.target.value)}
                          onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                          className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-amber-400 focus:outline-none pr-8"
                        />
                        {isSearching && (
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2">
                            <svg className="animate-spin w-4 h-4 text-amber-500" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                            </svg>
                          </span>
                        )}
                      </div>
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => { setSearchQuery(''); setSuggestions([]); setShowSuggestions(false); }}
                          className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-500 rounded-lg transition-colors"
                          title="Clear search"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    {/* Suggestions Dropdown */}
                    {showSuggestions && suggestions.length > 0 && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden z-50">
                        {suggestions.map((s, idx) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => handleSelectSuggestion(s)}
                            className={`w-full text-left px-4 py-3 text-sm hover:bg-amber-50 transition-colors flex items-start gap-3 ${
                              idx < suggestions.length - 1 ? 'border-b border-gray-50' : ''
                            }`}
                          >
                            <MapPin className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                            <span className="text-gray-700 leading-snug">{s.place_name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="rounded-xl overflow-hidden border border-gray-100 shadow-inner relative">
                  {MAPBOX_TOKEN ? (
                    <Map
                      ref={mapRef}
                      initialViewState={{
                        longitude: mapLocation?.lng || initialCenter.lng,
                        latitude: mapLocation?.lat || initialCenter.lat,
                        zoom: 16,
                        pitch: 60,
                        bearing: -17.6
                      }}
                      style={mapContainerStyle}
                      mapStyle={mapStyle}
                      mapboxAccessToken={MAPBOX_TOKEN}
                      onError={(e) => {
                        console.warn('Mapbox satellite tiles unavailable, switching to OpenStreetMap fallback:', e);
                        setMapStyle(OSM_FALLBACK_STYLE);
                      }}
                      onClick={handleMapClick}
                      cursor="pointer"
                      antialias={true}
                    >
                      <Layer
                        id="3d-buildings"
                        source="composite"
                        source-layer="building"
                        filter={['==', 'extrude', 'true']}
                        type="fill-extrusion"
                        minzoom={15}
                        paint={{
                          'fill-extrusion-color': '#aaa',
                          'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 15, 0, 15.05, ['get', 'height']],
                          'fill-extrusion-base': ['interpolate', ['linear'], ['zoom'], 15, 0, 15.05, ['get', 'min_height']],
                          'fill-extrusion-opacity': 0.6
                        }}
                      />
                      {mapLocation && (
                        <Marker longitude={mapLocation.lng} latitude={mapLocation.lat} anchor="bottom">
                          <MapPin className="w-8 h-8 text-amber-500 fill-amber-500 shadow-md rounded-full" />
                        </Marker>
                      )}
                    </Map>
                  ) : (
                    <div style={mapContainerStyle} className="bg-gray-100 flex items-center justify-center p-6 text-center">
                      <p className="text-gray-500 font-medium">Map cannot load: VITE_MAPBOX_TOKEN is missing in the environment variables.</p>
                    </div>
                  )}
                </div>


                <div className="mt-3">
                  {!coordinatesMissing ? (
                    <div className="flex items-center gap-2 text-xs font-semibold text-green-700 bg-green-50 border border-green-200 px-3 py-2 rounded-xl">
                      <CheckCircle className="w-4 h-4 text-green-600 shrink-0" />
                      <span>Location successfully pinned on map</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 px-3 py-2 rounded-xl">
                      <MapPin className="w-4 h-4 text-amber-500 shrink-0" />
                      <span>Search above or click on the map to pin the hostel location.</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Hostel Name *</label>
                  <input required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-400 focus:outline-none" placeholder="e.g. Prestige Elite" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">University *</label>
                  <select required value={formData.universityId} onChange={e => setFormData({ ...formData, universityId: e.target.value })} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-400 focus:outline-none">
                    {universities.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1 flex items-center gap-2"><MapPin className="w-4 h-4 text-gray-400"/> Address</label>
                  <input value={formData.address} onChange={e => setFormData({ ...formData, address: e.target.value })} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-400 focus:outline-none" placeholder="123 Campus Road" />
                </div>


                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1 flex items-center gap-2"><DollarSign className="w-4 h-4 text-gray-400"/> Price Range</label>
                  <input value={formData.priceRange} onChange={e => setFormData({ ...formData, priceRange: e.target.value })} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-400 focus:outline-none" placeholder="GH₵1000 - GH₵2000" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Payment Period</label>
                  <select value={formData.paymentPeriod} onChange={e => setFormData({ ...formData, paymentPeriod: e.target.value })} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-400 focus:outline-none cursor-pointer">
                    <option value="semester">Per Semester</option>
                    <option value="academic_year">Per Academic Year</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1 flex items-center justify-between">
                    <span>Distance from Campus</span>
                    {(() => {
                      const uni = universities.find(u => u.id === formData.universityId);
                      if (uni?.lat && uni?.lng && mapLocation?.lat) {
                        return <span className="text-xs text-green-600 font-semibold">⚡ Auto-calculated</span>;
                      }
                      return <span className="text-xs text-gray-400 font-normal">Auto-calc when pinned</span>;
                    })()}
                  </label>
                  <input value={formData.distance} onChange={e => setFormData({ ...formData, distance: e.target.value })} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-400 focus:outline-none" placeholder="e.g. 1.5 km" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Facilities (comma-separated)</label>
                  <input value={formData.facilities} onChange={e => setFormData({ ...formData, facilities: e.target.value })} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-400 focus:outline-none" placeholder="WiFi, Security, Generator" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
                  <textarea value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} rows={3} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-400 focus:outline-none resize-none" placeholder="Describe the hostel facilities and vibe..." />
                </div>
              </div>
            </div>

            {/* Hostel Manager Setup */}
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                <h2 className="text-xl font-bold text-gray-900">Hostel Manager Assignment</h2>
                <div className="inline-flex rounded-xl bg-gray-100 p-1">
                  <button
                    type="button"
                    onClick={() => setUseInviteLink(true)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${useInviteLink ? 'bg-amber-500 text-white shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
                  >
                    Confidential Setup Link (Recommended)
                  </button>
                  <button
                    type="button"
                    onClick={() => setUseInviteLink(false)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${!useInviteLink ? 'bg-amber-500 text-white shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
                  >
                    Set Credentials Now
                  </button>
                </div>
              </div>

              <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 grid sm:grid-cols-2 gap-5">
                {useInviteLink && (
                  <div className="sm:col-span-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      A private one-time link will be generated so the hostel manager can confidentially set their own password (or link an existing manager account) and enter their private Bank/MoMo payout details.
                    </span>
                  </div>
                )}
                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Manager Name</label>
                  <input type="text" value={formData.managerFullName} onChange={e => setFormData({ ...formData, managerFullName: e.target.value })} className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-400 focus:outline-none" placeholder="Hostel Manager Full Name" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Manager Email</label>
                  <input type="email" value={formData.managerEmail} onChange={e => setFormData({ ...formData, managerEmail: e.target.value })} className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-400 focus:outline-none" placeholder="manager@example.com (reuses existing if registered)" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Manager Phone</label>
                  <input type="tel" value={formData.managerPhone} onChange={e => setFormData({ ...formData, managerPhone: e.target.value })} className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-400 focus:outline-none" placeholder="+233 24 123 4567" />
                </div>
                {!useInviteLink && (
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Manager Password (leave blank if manager email already exists)</label>
                    <input type="password" value={formData.managerPassword} onChange={e => setFormData({ ...formData, managerPassword: e.target.value })} className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-400 focus:outline-none" placeholder="Create a password" />
                  </div>
                )}
              </div>
            </div>

            {/* Payout Details */}
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-4">Fee Structure {useInviteLink ? '' : '& Payout Details'}</h2>
              <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 grid sm:grid-cols-2 gap-5">
                {!useInviteLink && (
                  <>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Bank Name / MoMo</label>
                  <select value={formData.bankCode} onChange={e => setFormData({ ...formData, bankCode: e.target.value })} className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-400 focus:outline-none">
                    <option value="">Select Option</option>
                    <optgroup label="Mobile Money">
                      <option value="MTN">MTN Mobile Money</option>
                      <option value="VOD">Vodafone Cash / Telecel</option>
                      <option value="ATL">AirtelTigo Money</option>
                    </optgroup>
                    <optgroup label="Traditional Banks (Ghana GHIPSS)">
                      <option value="130100">Ecobank Ghana Limited</option>
                      <option value="040100">GCB Bank Limited</option>
                      <option value="240100">Fidelity Bank Ghana Limited</option>
                      <option value="030100">Absa Bank Ghana Ltd</option>
                      <option value="190100">Stanbic Bank Ghana Limited</option>
                      <option value="280100">Access Bank Ghana</option>
                      <option value="230100">Guaranty Trust Bank (GTBank)</option>
                      <option value="120100">Zenith Bank Ghana</option>
                      <option value="060100">United Bank for Africa (UBA)</option>
                      <option value="140100">CalBank PLC</option>
                      <option value="340100">Consolidated Bank Ghana (CBG)</option>
                      <option value="020100">Standard Chartered Bank Ghana</option>
                      <option value="080100">ADB Bank Limited</option>
                      <option value="110100">Republic Bank (GH) Limited</option>
                      <option value="170100">First Atlantic Bank Limited</option>
                      <option value="330100">First National Bank Ghana</option>
                      <option value="090100">Société Générale Ghana</option>
                      <option value="180100">Prudential Bank Limited</option>
                      <option value="200100">FBNBank Ghana Limited</option>
                      <option value="210100">Bank of Africa Ghana</option>
                      <option value="360100">OmniBSIC Bank Ghana</option>
                    </optgroup>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Account Number</label>
                  <input type="text" value={formData.accountNumber} onChange={e => setFormData({ ...formData, accountNumber: e.target.value })} className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-400 focus:outline-none" placeholder="0540000000" />
                </div>
                  </>
                )}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Fee Structure</label>
                  <select value={formData.commissionType} onChange={e => setFormData({ ...formData, commissionType: e.target.value })} className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-400 focus:outline-none">
                    <option value="split">Percentage Split (Platform takes 5%)</option>
                    <option value="flat">Flat Platform Fee (Added to Room Price)</option>
                  </select>
                </div>
                {formData.commissionType === 'flat' && (
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Platform Fee Amount (GH₵)</label>
                    <input type="number" value={formData.platformFee} onChange={e => setFormData({ ...formData, platformFee: e.target.value })} className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-400 focus:outline-none" placeholder="e.g. 300" />
                  </div>
                )}
              </div>
            </div>

            {/* Gallery Upload */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2"><ImageIcon className="w-5 h-5 text-amber-500"/> Image Gallery</h2>
                <span className="text-sm text-gray-500">{gallery.length} / 9 images</span>
              </div>
              
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
                {gallery.map((img, idx) => (
                  <div key={idx} className="bg-gray-50 rounded-2xl p-3 border border-gray-200 relative group">
                    <button type="button" onClick={() => setGallery(prev => prev.filter((_, i) => i !== idx))} className="absolute top-4 right-4 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity z-10 shadow-sm"><X className="w-4 h-4" /></button>
                    <div className="aspect-video w-full rounded-xl overflow-hidden mb-3 bg-gray-200 relative">
                      <img src={img.previewUrl} alt="Preview" className={`w-full h-full object-cover transition-opacity ${img.isUploading ? 'opacity-50' : 'opacity-100'}`} />
                      {img.isUploading && <div className="absolute inset-0 flex items-center justify-center"><div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div></div>}
                    </div>
                    <input type="text" value={img.desc} onChange={e => {
                      const newG = [...gallery];
                      newG[idx].desc = e.target.value;
                      setGallery(newG);
                    }} placeholder="Description (e.g. Gym, Parking)" className="w-full text-sm px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400 bg-white" />
                  </div>
                ))}

                {gallery.length < 9 && (
                  <div onClick={() => fileInputRef.current?.click()} className="aspect-[4/3] rounded-2xl border-2 border-dashed border-gray-300 hover:border-amber-400 bg-gray-50 hover:bg-amber-50 cursor-pointer flex flex-col items-center justify-center text-gray-500 transition-colors">
                    <UploadCloud className="w-8 h-8 mb-2 text-gray-400" />
                    <span className="text-sm font-semibold">Upload Image</span>
                    <span className="text-xs text-gray-400 mt-1">Up to 15MB</span>
                  </div>
                )}
              </div>
              <input type="file" ref={fileInputRef} className="hidden" accept="image/*" multiple onChange={handleFileChange} />
            </div>

            <div className="pt-6 border-t border-gray-100 flex justify-end gap-4">
              <button type="button" onClick={() => navigate(-1)} className="px-6 py-3 rounded-xl border border-gray-200 font-semibold text-gray-600 hover:bg-gray-50">Cancel</button>
              <button type="submit" disabled={isSubmitting || gallery.some(g => g.isUploading)} className="px-8 py-3 rounded-xl bg-amber-500 font-bold text-white hover:bg-amber-600 disabled:opacity-60 shadow-lg shadow-amber-500/30">
                {isSubmitting ? 'Saving...' : 'Publish Hostel'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {generatedInviteUrl && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                <Link2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Hostel Published &amp; Manager Link Ready</h3>
                <p className="text-xs text-gray-500">Send this private setup link to the hostel manager so they can confidentially set their password and payout account.</p>
              </div>
            </div>

            <div className="p-3.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono text-gray-700 break-all">
              {generatedInviteUrl}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(generatedInviteUrl);
                  setCopiedInvite(true);
                  setTimeout(() => setCopiedInvite(false), 2000);
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                {copiedInvite ? 'Copied Link!' : 'Copy Setup Link'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setGeneratedInviteUrl(null);
                  navigate(-1);
                }}
                className="py-2.5 px-5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
