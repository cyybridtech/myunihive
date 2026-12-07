import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Shield, Star, MapPin, CreditCard, MessageCircle, ChevronRight, CheckCircle, Users, Building2, Award, Hexagon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { updateMetaTags, injectJsonLd } from '../utils/seo';

import { getPlatformStats } from '../api/api.js';
import { optimizeImageUrl } from '../utils/imageOptimizer';
import { SplitTextReveal, CountUpNumber, SpotlightCard, ScrollReveal } from '../components/AnimatedBits';

export default function HomePage() {
  const { hostels, universities, reviews, selectedUniversity, setSelectedUniversity } = useApp();
  const [searchUni, setSearchUni] = useState(selectedUniversity || 'all');
  const [stats, setStats] = useState({
    students: '0',
    hostels: hostels.length.toString(),
    universities: universities.length.toString(),
    bookings: '0'
  });
  const navigate = useNavigate();

  // Load real-time stats from database
  useEffect(() => {
    getPlatformStats()
      .then((res: any) => {
        if (res.status === 'success' && res.stats) {
          setStats({
            students: res.stats.students ? `${res.stats.students}` : '0',
            hostels: `${res.stats.hostels}`,
            universities: `${res.stats.universities}`,
            bookings: res.stats.bookings ? `${res.stats.bookings}` : '0'
          });
        }
      })
      .catch(() => {
        setStats({
          students: '0',
          hostels: hostels.length.toString(),
          universities: universities.length.toString(),
          bookings: '0'
        });
      });
  }, [hostels.length, universities.length]);

  // Keep search dropdown in sync when universities load
  useEffect(() => {
    if (universities.length > 0) {
      if (!searchUni || searchUni === 'u1' || (!universities.some(u => u.id === searchUni) && searchUni !== 'all')) {
        setSearchUni('all');
      }
    }
  }, [universities, searchUni]);

  const featuredHostels = [...hostels].sort((a, b) => b.rating - a.rating).slice(0, 4);

  const handleSearch = () => {
    if (searchUni === 'all') {
      setSelectedUniversity('all');
      navigate('/hostels?university=all');
    } else {
      setSelectedUniversity(searchUni);
      navigate(`/hostels?university=${searchUni}`);
    }
  };

  useEffect(() => {
    updateMetaTags({
      title: "UNIHIVE | Student Hostel Booking & Accommodation Platform in Ghana",
      description: "Search and book 100% verified student hostels and private rooms in Ghana near UG Legon, KNUST, UCC, and more. Secure reservation, scam-free booking.",
      keywords: "student hostels ghana, unihive, booking student accommodation, hostels near legon, hostels near knust, hostels near ucc, verified student rooms ghana",
    });

    const schemaData = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebSite",
          "@id": "https://unihivegh.com/#website",
          "url": "https://unihivegh.com/",
          "name": "UNIHIVE",
          "description": "Student Hostel Booking & Accommodation Platform in Ghana",
          "publisher": {
            "@id": "https://unihivegh.com/#organization"
          }
        },
        {
          "@type": "Organization",
          "@id": "https://unihivegh.com/#organization",
          "name": "UNIHIVE",
          "url": "https://unihivegh.com/",
          "logo": {
            "@type": "ImageObject",
            "url": "https://unihivegh.com/icons/icon-192.png"
          },
          "contactPoint": {
            "@type": "ContactPoint",
            "telephone": "+233-53-314-3634",
            "contactType": "customer service",
            "email": "cyybridtechnnology@gmail.com"
          }
        }
      ]
    };

    const cleanup = injectJsonLd("home-global-schema", schemaData);
    return () => {
      cleanup();
    };
  }, []);

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-amber-600 via-amber-500 to-orange-500 overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=1920&q=40')] bg-cover bg-center opacity-15"></div>
        <div className="absolute inset-0 bg-gradient-to-br from-amber-950/70 via-amber-800/45 to-orange-700/55"></div>
        {/* Subtle ambient grid pattern */}
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.45) 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-28">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-md border border-white/20 rounded-full px-4 py-1.5 mb-6 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <Shield className="w-4 h-4 text-amber-200" />
              <span className="text-sm text-amber-50 font-medium">100% Verified Hostels Only</span>
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold text-white leading-tight tracking-tight mb-6">
              <SplitTextReveal text="Find Your Perfect" />
              <br />
              <SplitTextReveal
                text="Student Hostel in Ghana"
                delay={220}
                className="text-amber-200"
              />
            </h1>
            <p className="text-lg md:text-xl text-amber-100/95 mb-10 max-w-2xl mx-auto leading-relaxed">
              UNIHIVE helps students book affordable, verified hostels in Ghana near University of Ghana, KNUST, UCC and other major campuses. No scams, no surprises — just trusted accommodation.
            </p>

            <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl shadow-amber-950/25 p-2.5 max-w-2xl mx-auto border border-white/50">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="flex-1 relative">
                  <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-amber-500" />
                  <select
                    aria-label="Select university"
                    value={searchUni}
                    onChange={e => setSearchUni(e.target.value)}
                    className="w-full pl-11 pr-4 py-3.5 bg-gray-50 hover:bg-gray-100/80 rounded-xl text-gray-800 font-medium focus:outline-none focus:ring-2 focus:ring-amber-400 appearance-none cursor-pointer transition-colors"
                  >
                    <option value="all">All Universities ({hostels.length} hostels)</option>
                    {universities.map(u => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={handleSearch}
                  className="bg-amber-500 hover:bg-amber-600 active:scale-[0.98] text-white px-8 py-3.5 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all shadow-lg shadow-amber-500/30 hover:shadow-amber-600/40 cursor-pointer"
                >
                  <Search className="w-5 h-5" /> Search Hostels
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { icon: Users, label: 'Happy Students', value: stats.students },
              { icon: Building2, label: 'Verified Hostels', value: stats.hostels },
              { icon: Award, label: 'Universities', value: stats.universities },
              { icon: CreditCard, label: 'Bookings Made', value: stats.bookings },
            ].map(s => (
              <SpotlightCard
                key={s.label}
                spotlightColor="rgba(255, 255, 255, 0.18)"
                className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4 text-center transition-transform duration-300 hover:-translate-y-0.5"
              >
                <s.icon className="w-6 h-6 text-amber-200 mx-auto mb-2" />
                <p className="text-2xl font-extrabold text-white tracking-tight">
                  <CountUpNumber value={s.value} />
                </p>
                <p className="text-xs text-amber-100/90 font-medium">{s.label}</p>
              </SpotlightCard>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 bg-gray-50/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <span className="inline-block text-xs font-bold uppercase tracking-widest text-amber-600 bg-amber-50 border border-amber-200/70 px-3 py-1 rounded-full mb-3">
              Simple 4-Step Process
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 tracking-tight mb-4">How UniHive Works</h2>
            <p className="text-gray-500 max-w-2xl mx-auto">Book your perfect hostel in 4 simple steps. Our team verifies every listing so you can book with confidence.</p>
          </div>
          <ScrollReveal className="grid md:grid-cols-4 gap-6">
            {[
              { step: '01', icon: Search, title: 'Search', desc: 'Select your university and browse verified hostels nearby' },
              { step: '02', icon: Building2, title: 'Compare', desc: 'View photos, facilities, prices and read student reviews' },
              { step: '03', icon: CreditCard, title: 'Book & Pay', desc: 'Select a room and pay a small reservation fee to secure it' },
              { step: '04', icon: CheckCircle, title: 'Move In', desc: 'Get your booking confirmed and move into your new home' },
            ].map((item, i) => (
              <SpotlightCard
                key={i}
                className="reveal-item opacity-0 bg-white rounded-2xl p-6 border border-gray-200/70 shadow-sm hover:shadow-md transition-all duration-300 text-center group"
              >
                <div className="w-14 h-14 bg-amber-50 border border-amber-100 rounded-2xl flex items-center justify-center mx-auto mb-5 group-hover:bg-amber-500 group-hover:scale-105 transition-all duration-300">
                  <item.icon className="w-6 h-6 text-amber-600 group-hover:text-white transition-colors duration-300" />
                </div>
                <span className="text-[11px] font-bold text-amber-600 tracking-widest mb-1.5 block">STEP {item.step}</span>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{item.desc}</p>
                {i < 3 && <ChevronRight className="hidden md:block absolute top-10 -right-3 w-5 h-5 text-amber-300" />}
              </SpotlightCard>
            ))}
          </ScrollReveal>
        </div>
      </section>

      {/* Featured Hostels */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-10">
            <div>
              <span className="inline-block text-xs font-bold uppercase tracking-widest text-amber-600 mb-2">
                Handpicked Near Campus
              </span>
              <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight mb-2">Featured Hostels</h2>
              <p className="text-gray-500">Top-rated verified hostels picked by our team</p>
            </div>
            <Link to="/hostels?university=all" className="hidden md:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-50 text-amber-700 hover:bg-amber-100 font-semibold text-sm transition-colors">
              View All <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <ScrollReveal triggerKey={featuredHostels.length} className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredHostels.map(hostel => {
              const uni = universities.find(u => u.id === hostel.universityId);
              return (
                <SpotlightCard
                  key={hostel.id}
                  className="reveal-item opacity-0 bg-white rounded-2xl shadow-sm border border-gray-200/80 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group"
                >
                  <Link to={`/hostels/${hostel.id}`} className="block">
                    <div className="relative h-48 overflow-hidden">
                      <img src={optimizeImageUrl(hostel.mainImage, 600)} alt={hostel.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                      {hostel.verified && (
                        <div className="absolute top-3 left-3 bg-emerald-500 text-white text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                          <CheckCircle className="w-3 h-3" /> Verified
                        </div>
                      )}
                      <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm text-gray-800 text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1 shadow-sm">
                        <Star className="w-3 h-3 text-amber-500 fill-amber-500" /> {hostel.rating}
                      </div>
                    </div>
                    <div className="p-4">
                      <h3 className="font-bold text-gray-900 mb-1 truncate">{hostel.name}</h3>
                      <p className="text-xs text-gray-500 flex items-center gap-1 mb-3">
                        <MapPin className="w-3 h-3 text-amber-500 shrink-0" /> {hostel.distanceFromCampus} from {uni?.name?.split(' ').slice(0, 3).join(' ')}
                      </p>
                      <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                        <span className="text-amber-600 font-bold text-sm">{hostel.priceRange}</span>
                        <span className="text-xs text-gray-400">{hostel.reviewCount} reviews</span>
                      </div>
                    </div>
                  </Link>
                </SpotlightCard>
              );
            })}
          </ScrollReveal>
          <div className="text-center mt-8 md:hidden">
            <Link to="/hostels?university=all" className="inline-flex items-center gap-1 text-amber-600 font-semibold">View All Hostels <ChevronRight className="w-4 h-4" /></Link>
          </div>
        </div>
      </section>

      {/* Why UniHive */}
      <section className="py-20 bg-gray-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <span className="inline-block text-xs font-bold uppercase tracking-widest text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-full mb-3">
              Built for Safety
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight mb-4">Why Students Trust UniHive</h2>
            <p className="text-gray-400 max-w-2xl mx-auto">We&apos;re not just a listing platform — we physically verify every hostel before it goes live.</p>
          </div>
          <ScrollReveal className="grid md:grid-cols-3 gap-6">
            {[
              { icon: Shield, title: 'Physically Verified', desc: 'Every hostel is personally inspected by our team. We check safety, facilities, and living conditions before listing.' },
              { icon: CreditCard, title: 'Secure Payments', desc: 'Pay only a small reservation fee to secure your room. Full payment is made directly to the hostel upon move-in.' },
              { icon: MessageCircle, title: 'Direct Communication', desc: 'Chat directly with hostel managers through our platform. Get answers to your questions before booking.' },
            ].map((item, i) => (
              <SpotlightCard
                key={i}
                spotlightColor="rgba(245, 158, 11, 0.16)"
                className="reveal-item opacity-0 bg-gray-900/90 rounded-2xl p-8 border border-gray-800 hover:border-amber-500/40 transition-colors"
              >
                <div className="w-12 h-12 bg-amber-500/15 border border-amber-500/20 rounded-xl flex items-center justify-center mb-5">
                  <item.icon className="w-6 h-6 text-amber-400" />
                </div>
                <h3 className="text-lg font-bold text-white mb-3">{item.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{item.desc}</p>
              </SpotlightCard>
            ))}
          </ScrollReveal>
        </div>
      </section>

      {/* Testimonials */}
      {reviews.length > 0 && (
        <section className="py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-14">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">What Students Say</h2>
              <p className="text-gray-500">Real reviews from verified residents</p>
            </div>
            <div className="grid md:grid-cols-3 gap-8">
              {reviews.slice(0, 3).map(review => (
                <div key={review.id} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                  <div className="flex items-center gap-1 mb-4">
                    {[1, 2, 3, 4, 5].map(s => (
                      <Star key={s} className={`w-4 h-4 ${s <= review.rating ? 'text-amber-500 fill-amber-500' : 'text-gray-300'}`} />
                    ))}
                  </div>
                  <p className="text-gray-600 text-sm mb-5 leading-relaxed">&ldquo;{review.comment}&rdquo;</p>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-sm">{review.userAvatar}</div>
                    <div>
                      <p className="font-semibold text-gray-800 text-sm">{review.userName}</p>
                      <p className="text-xs text-gray-500">{review.date}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="py-20 bg-gradient-to-r from-amber-500 to-orange-500">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <Hexagon className="w-12 h-12 text-white/80 mx-auto mb-6" />
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">Ready to Find Your Home Away From Home?</h2>
          <p className="text-amber-100 mb-8 text-lg">Join thousands of students who have found their perfect hostel through UniHive.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register" className="bg-white text-amber-600 px-8 py-3.5 rounded-xl font-bold hover:bg-amber-50 transition-colors shadow-lg">
              Create Free Account
            </Link>
            <Link to="/hostels?university=all" className="bg-amber-600 text-white px-8 py-3.5 rounded-xl font-bold hover:bg-amber-700 transition-colors border border-amber-400">
              Browse Hostels
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-10">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="bg-amber-500 p-1.5 rounded-lg">
                  <Hexagon className="w-5 h-5 text-white" />
                </div>
                <span className="text-lg font-bold text-white">Uni<span className="text-amber-500">Hive</span></span>
              </div>
              <p className="text-sm leading-relaxed">The trusted platform for verified student hostel accommodation across Ghana.</p>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Platform</h4>
              <ul className="space-y-2 text-sm">
                <li><Link to="/hostels" className="hover:text-amber-400 transition-colors">Browse Hostels</Link></li>
                <li><Link to="/register" className="hover:text-amber-400 transition-colors">Create Account</Link></li>
                <li><Link to="/login" className="hover:text-amber-400 transition-colors">Sign In</Link></li>
                <li><Link to="/terms" className="hover:text-amber-400 transition-colors">Terms &amp; Conditions</Link></li>
                <li><Link to="/privacy" className="hover:text-amber-400 transition-colors">Privacy Policy &amp; Data Deletion</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Universities</h4>
              <ul className="space-y-2 text-sm">
                {universities.slice(0, 4).map(u => (
                  <li key={u.id}><span className="hover:text-amber-400 cursor-pointer transition-colors">{u.name.split(' ').slice(0, 3).join(' ')}</span></li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Contact</h4>
              <ul className="space-y-2 text-sm">
                <li>cyybridtechnnology@gmail.com</li>
                <li>+233 53 314 3634</li>
                <li>Accra, Ghana</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-12 pt-8 text-center text-sm">
            <p>&copy; 2026 UniHive by Cyybrid Technology. All rights reserved. Built with ❤️ for students.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
