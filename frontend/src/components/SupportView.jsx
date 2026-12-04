import React, { useEffect, useState } from "react";
import {
  Building2,
  CalendarPlus,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  Compass,
  FileText,
  Lock,
  MapPin,
  LocateFixed,
  PhoneCall,
  Navigation,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  X
} from "lucide-react";
import { apiRequest } from "../api";

const SYMPTOM_OPTIONS = {
  women: [
    { id: "fatigue", label: "Tiredness / dizziness / pale eyelids", urgent: false, question: "Could I get a hemoglobin check for anemia?" },
    { id: "cycle", label: "Irregular or very painful periods", urgent: false, question: "What checkups help evaluate painful or irregular cycles?" },
    { id: "anc_routine", label: "Routine pregnancy ANC checkup / MCP card", urgent: false, question: "Are my BP, weight, hemoglobin, and vaccines on schedule?" },
    { id: "preg_redflag", label: "Pregnancy: sudden face swelling, blurred vision, or bleeding", urgent: true, question: "Immediate urgent maternity assessment needed." }
  ],
  men: [
    { id: "bp_check", label: "Headaches, high BP reading, or family diabetes history", urgent: false, question: "Should we check fasting blood sugar, BP, and cholesterol today?" },
    { id: "sleep_stress", label: "Poor sleep, work stress, or constant exhaustion", urgent: false, question: "What safe lifestyle or counseling steps can improve sleep & stress?" },
    { id: "urinary", label: "Urinary burning or frequent night urination", urgent: false, question: "Could we run a simple urine/prostate checkup?" },
    { id: "chest_redflag", label: "Chest tightness, jaw/arm pain, or sudden breathlessness", urgent: true, question: "Immediate urgent cardiac/emergency evaluation needed." }
  ]
};

const OVERPASS_URL = "https://overpass-api.de/api/interpreter";

function distanceBetweenKm(lat1, lon1, lat2, lon2) {
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const dLat = radians(lat2 - lat1);
  const dLon = radians(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function mapNearbyClinic(element, center) {
  const lat = Number(element.lat ?? element.center?.lat);
  const lon = Number(element.lon ?? element.center?.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  return {
    clinicId: `osm-${element.type}-${element.id}`,
    name: element.tags?.name || element.tags?.brand || element.tags?.operator || "Healthcare provider (name not listed)",
    type: element.tags?.amenity || element.tags?.healthcare || "Healthcare provider",
    distanceKm: distanceBetweenKm(center.lat, center.lon, lat, lon),
    lat,
    lon,
    phone: element.tags?.phone || element.tags?.["contact:phone"] || "",
    hours: element.tags?.opening_hours || "Hours not listed",
    address: [element.tags?.["addr:street"], element.tags?.["addr:housenumber"], element.tags?.["addr:suburb"], element.tags?.["addr:city"]].filter(Boolean).join(", "),
    sourceUrl: `https://www.openstreetmap.org/${element.type}/${element.id}`,
    freeCare: [element.tags?.fee, element.tags?.charge].some((value) => /^(no|free|0)$/i.test(String(value || ""))),
    open24x7: /^(24\/7|24 hours)$/i.test(element.tags?.opening_hours || "")
  };
}

function nearbyPosition(clinic, center, radiusKm) {
  const latDelta = (clinic.lat - center.lat) * 110540;
  const lonDelta = (clinic.lon - center.lon) * 111320 * Math.cos((center.lat * Math.PI) / 180);
  return {
    left: `${Math.max(8, Math.min(92, 50 + (lonDelta / (radiusKm * 2000)) * 100))}%`,
    top: `${Math.max(8, Math.min(92, 50 - (latDelta / (radiusKm * 2000)) * 100))}%`
  };
}

function nearbyMapUrl(center, radiusKm) {
  const radiusMeters = radiusKm * 1000;
  const latRadius = radiusMeters / 110540;
  const lonRadius = radiusMeters / (111320 * Math.max(0.2, Math.cos((center.lat * Math.PI) / 180)));
  const bounds = [center.lon - lonRadius, center.lat - latRadius, center.lon + lonRadius, center.lat + latRadius].join(",");
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bounds)}&layer=mapnik&marker=${center.lat}%2C${center.lon}`;
}

export default function SupportView({ state, setState, initialSubtab = "clinics", onOpenAuth, showToast }) {
  const [subtab, setSubtab] = useState(initialSubtab);
  const [clinicQuery, setClinicQuery] = useState("");
  const [freeOnly, setFreeOnly] = useState(false);
  const [open24, setOpen24] = useState(false);
  const [locationStatus, setLocationStatus] = useState("idle");
  const [locationMessage, setLocationMessage] = useState("");
  const [userLocation, setUserLocation] = useState(null);
  const [nearbyClinics, setNearbyClinics] = useState([]);
  const [selectedNearbyId, setSelectedNearbyId] = useState("");
  const [searchRadiusKm, setSearchRadiusKm] = useState(5);
  const [savedClinics, setSavedClinics] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("sakhi_saved_clinics") || "[]");
    } catch {
      return [];
    }
  });

  // Pre-Clinic Visit Prep Helper state
  const [prepGender, setPrepGender] = useState(state.user?.gender === "men" ? "men" : "women");
  const [prepSelected, setPrepSelected] = useState([]);
  const [prepDays, setPrepDays] = useState("3–7 days");

  // Appointment Booking Modal state
  const [bookingClinic, setBookingClinic] = useState(null);
  const [bookingVisitType, setBookingVisitType] = useState("Routine Checkup & Screening");
  const [bookingDate, setBookingDate] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [bookingSlot, setBookingSlot] = useState("10:00 AM – 12:00 PM");
  const [bookingAlias, setBookingAlias] = useState(state.user?.name || "Community Member");
  const [bookingNotes, setBookingNotes] = useState("");
  const [bookingBusy, setBookingBusy] = useState(false);

  // Private Q&A state
  const [alias, setAlias] = useState(state.user?.name || "Guest-Alias");
  const [category, setCategory] = useState("General & Preventive Care");
  const [question, setQuestion] = useState("");
  const [allowPublic, setAllowPublic] = useState(false);
  const [submittedQ, setSubmittedQ] = useState(null);

  const [lookupCode, setLookupCode] = useState("");
  const [lookedUpQ, setLookedUpQ] = useState(null);
  const [facilitatorInbox, setFacilitatorInbox] = useState(null);
  const [replyInputs, setReplyInputs] = useState({});

  useEffect(() => {
    if (state.user?.gender === "men" || state.user?.gender === "women") {
      setPrepGender(state.user.gender);
      setPrepSelected([]);
    }
    if (state.user?.name) {
      setBookingAlias(state.user.name);
      setAlias(state.user.name);
    }
  }, [state.user?.gender, state.user?.name]);

  const filteredClinics = state.clinics.filter((c) => {
    if (freeOnly && !c.freeCare) return false;
    if (open24 && !c.open24x7) return false;
    if (!clinicQuery.trim()) return true;
    const q = clinicQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.district.toLowerCase().includes(q) ||
      c.type.toLowerCase().includes(q) ||
      c.services.some((s) => s.toLowerCase().includes(q))
    );
  });

  const filteredNearbyClinics = nearbyClinics.filter((clinic) => {
    if (freeOnly && !clinic.freeCare) return false;
    if (open24 && !clinic.open24x7) return false;
    if (!clinicQuery.trim()) return true;
    const query = clinicQuery.toLowerCase();
    return [clinic.name, clinic.type, clinic.address].some((value) => value?.toLowerCase().includes(query));
  });

  const findNearbyClinics = () => {
    if (!navigator.geolocation) {
      setLocationStatus("error");
      setLocationMessage("Location isn’t supported by this browser. You can still browse the sample directory below.");
      return;
    }
    setLocationStatus("loading");
    setLocationMessage("Waiting for location permission…");
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      const center = { lat: coords.latitude, lon: coords.longitude };
      setUserLocation(center);
      setLocationMessage(`Searching OpenStreetMap for healthcare providers within ${searchRadiusKm} km…`);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 25000);
      const query = `[out:json][timeout:20];(nwr[amenity~"^(clinic|hospital|doctors)$"](around:${searchRadiusKm * 1000},${center.lat},${center.lon});nwr[healthcare~"^(clinic|hospital|doctor|centre|center|health_post)$"](around:${searchRadiusKm * 1000},${center.lat},${center.lon}););out center tags;`;
      try {
        const response = await fetch(OVERPASS_URL, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
          body: new URLSearchParams({ data: query }),
          signal: controller.signal
        });
        if (!response.ok) throw new Error(`Map data service returned ${response.status}.`);
        const payload = await response.json();
        const results = (payload.elements || []).map((element) => mapNearbyClinic(element, center)).filter((clinic) => clinic && clinic.distanceKm <= searchRadiusKm)
          .sort((a, b) => a.distanceKm - b.distanceKm);
        setNearbyClinics(results);
        setSelectedNearbyId(results[0]?.clinicId || "");
        setLocationStatus(results.length ? "ready" : "empty");
        setLocationMessage(results.length
          ? `${results.length} OpenStreetMap listings found within ${searchRadiusKm} km. Distances are approximate straight-line estimates.`
          : `No mapped healthcare providers were found within ${searchRadiusKm} km. Try the sample directory or search a wider area on OpenStreetMap.`);
      } catch (error) {
        setLocationStatus("error");
        setLocationMessage(error.name === "AbortError"
          ? "The nearby search took too long. Try again in a moment or browse the sample directory."
          : "Nearby map data is temporarily unavailable. You can still browse the sample directory below.");
      } finally {
        clearTimeout(timeout);
      }
    }, (error) => {
      setLocationStatus("error");
      setLocationMessage(error.code === error.PERMISSION_DENIED
        ? "Location access was declined. The sample directory remains available below."
        : "We couldn’t read your location. Check device location settings or browse the sample directory.");
    }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 });
  };

  const toggleSaveClinic = (clinicId, name) => {
    const next = savedClinics.includes(clinicId)
      ? savedClinics.filter((x) => x !== clinicId)
      : [...savedClinics, clinicId];
    setSavedClinics(next);
    localStorage.setItem("sakhi_saved_clinics", JSON.stringify(next));
    showToast(next.includes(clinicId) ? `Saved ${name} to your visit list.` : `Removed ${name} from saved.`);
  };

  const activeSymptomPool = SYMPTOM_OPTIONS[prepGender] || SYMPTOM_OPTIONS.women;
  const pickedSymptoms = activeSymptomPool.filter((s) => prepSelected.includes(s.id));
  const hasUrgentRedFlag = pickedSymptoms.some((s) => s.urgent);

  const buildVisitSummaryText = () => {
    const lines = [
      `Pre-Clinic Visit Summary (${prepGender === "men" ? "Men's Health" : "Women's Health"})`,
      `Duration: ${prepDays}`,
      `Concerns: ${pickedSymptoms.map((s) => s.label).join("; ") || "General Preventive Checkup"}`,
      `Questions for Clinician: ${pickedSymptoms.map((s) => s.question).join(" | ") || "What annual tests are recommended for my age?"}`
    ];
    return lines.join("\n");
  };

  const handleBookAppointment = async (e) => {
    e.preventDefault();
    if (!bookingClinic) return;
    setBookingBusy(true);
    try {
      const data = await apiRequest("/api/appointments", {
        method: "POST",
        body: JSON.stringify({
          clinicId: bookingClinic.clinicId,
          clinicName: bookingClinic.name,
          patientAlias: bookingAlias,
          gender: prepGender,
          visitType: bookingVisitType,
          preferredDate: bookingDate,
          timeSlot: bookingSlot,
          notes: bookingNotes
        })
      });
      setState((prev) => ({
        ...prev,
        appointments: [data.appointment, ...(prev.appointments || [])],
        scoreState: data.scoreState
      }));
      showToast(`Confirmed booking ${data.appointment.bookingCode} (+10 pts)!`);
      setBookingClinic(null);
      setBookingNotes("");
    } catch (err) {
      showToast(err.message);
    } finally {
      setBookingBusy(false);
    }
  };

  const submitPrivateQuestion = async (e) => {
    e.preventDefault();
    if (!question.trim()) {
      showToast("Please write your question first.");
      return;
    }
    try {
      const data = await apiRequest("/api/questions", {
        method: "POST",
        body: JSON.stringify({
          alias,
          category,
          question,
          language: state.language,
          allowAnonymizedSharing: allowPublic
        })
      });
      setSubmittedQ(data.question);
      setLookupCode(data.question.trackingCode);
      setLookedUpQ(data.question);
      setQuestion("");
      showToast(`Private question sent! Code: ${data.question.trackingCode}`);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    if (!lookupCode.trim()) return;
    try {
      const data = await apiRequest(`/api/questions?code=${encodeURIComponent(lookupCode.trim())}`);
      setLookedUpQ(data.question);
    } catch (err) {
      showToast(err.message);
    }
  };

  const loadFacilitatorQueue = async () => {
    try {
      const data = await apiRequest("/api/questions?role=facilitator");
      setFacilitatorInbox(data.questions);
    } catch (err) {
      showToast(err.message);
    }
  };

  const sendFacilitatorReply = async (questionId) => {
    const answer = (replyInputs[questionId] || "").trim();
    if (!answer) {
      showToast("Please enter a reply.");
      return;
    }
    try {
      const data = await apiRequest(`/api/questions/${questionId}/answer`, {
        method: "POST",
        body: JSON.stringify({ answer })
      });
      setFacilitatorInbox((prev) => prev.map((q) => (q.questionId === questionId ? data.question : q)));
      if (lookedUpQ?.questionId === questionId) setLookedUpQ(data.question);
      if (data.question.isPublicAnonymized) {
        setState((prev) => ({ ...prev, publicQuestions: [data.question, ...prev.publicQuestions] }));
      }
      showToast("Facilitator reply sent!");
    } catch (err) {
      showToast(err.message);
    }
  };

  const bookings = state.appointments || [];

  return (
    <>
      <div className="section-header">
        <div>
          <h2>Verified Clinics, Pre-Visit Prep &amp; Confidential Support</h2>
          <p className="muted">Prepare clear doctor questions, book a free clinic callback/slot, or ask a trained facilitator privately.</p>
        </div>
      </div>

      <div className="subtab-bar">
        <button type="button" className={`subtab ${subtab === "clinics" ? "active" : ""}`} onClick={() => setSubtab("clinics")}>
          <Building2 size={15} /> Clinics &amp; Bookings ({filteredClinics.length})
        </button>
        <button type="button" className={`subtab ${subtab === "prep" ? "active" : ""}`} onClick={() => setSubtab("prep")}>
          <FileText size={15} /> Pre-Clinic Visit Card
        </button>
        <button type="button" className={`subtab ${subtab === "qa" ? "active" : ""}`} onClick={() => setSubtab("qa")}>
          <Lock size={15} /> Private Facilitator Q&amp;A
        </button>
      </div>

      {subtab === "prep" && (
        <div className="grid-2" style={{ alignItems: "start" }}>
          <div className="card">
            <div className="section-header">
              <h3 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <FileText size={18} color="var(--plum)" /> Before You Visit a Clinic
              </h3>
              <div style={{ display: "flex", gap: "0.4rem" }}>
                <button
                  type="button"
                  className={`chip ${prepGender === "women" ? "active" : ""}`}
                  onClick={() => {
                    setPrepGender("women");
                    setPrepSelected([]);
                  }}
                >
                  Women
                </button>
                <button
                  type="button"
                  className={`chip ${prepGender === "men" ? "active" : ""}`}
                  onClick={() => {
                    setPrepGender("men");
                    setPrepSelected([]);
                  }}
                >
                  Men
                </button>
              </div>
            </div>
            <p className="muted">
              Select what you want to discuss so you don't forget anything during a busy clinic appointment (non-diagnostic prep tool).
            </p>

            <div style={{ display: "grid", gap: "0.55rem", marginBottom: "0.9rem" }}>
              {activeSymptomPool.map((item) => {
                const checked = prepSelected.includes(item.id);
                return (
                  <label
                    key={item.id}
                    className="card-soft"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.55rem",
                      cursor: "pointer",
                      borderColor: item.urgent && checked ? "var(--danger)" : checked ? "var(--plum)" : "var(--border)"
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setPrepSelected((prev) =>
                          prev.includes(item.id) ? prev.filter((x) => x !== item.id) : [...prev, item.id]
                        )
                      }
                    />
                    <span>
                      {item.label}{" "}
                      {item.urgent && <span className="badge badge-danger">Urgent Sign</span>}
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="form-group">
              <label htmlFor="prep-days">How long has this been happening?</label>
              <select id="prep-days" className="input" value={prepDays} onChange={(e) => setPrepDays(e.target.value)}>
                <option value="Started today / sudden">Started today / sudden</option>
                <option value="1–2 days">1–2 days</option>
                <option value="3–7 days">3–7 days</option>
                <option value="2+ weeks / ongoing">2+ weeks / ongoing</option>
                <option value="Routine checkup">Routine preventive checkup</option>
              </select>
            </div>
          </div>

          <div className="card">
            <div className="section-header">
              <h3>Your Clinic Visit Summary Card</h3>
              <span className={`badge ${hasUrgentRedFlag ? "badge-danger" : "badge-sage"}`}>
                {hasUrgentRedFlag ? "Urgent 24×7 Care" : "Routine / Planned"}
              </span>
            </div>

            {hasUrgentRedFlag && (
              <div className="card-soft" style={{ background: "var(--danger-soft)", borderColor: "var(--danger)", marginBottom: "0.85rem" }}>
                <strong style={{ color: "var(--danger)", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                  <ShieldAlert size={16} /> Please Seek Immediate 24×7 Care
                </strong>
                <div style={{ fontSize: "0.86rem", marginTop: "0.2rem" }}>
                  You selected an urgent warning sign. Call <strong>108</strong> or visit a 24×7 District/PHC Hospital immediately.
                </div>
              </div>
            )}

            <div className="card-soft" style={{ marginBottom: "0.85rem" }}>
              <div style={{ marginBottom: "0.4rem" }}>
                <strong>Profile:</strong> {prepGender === "men" ? "Men's Health" : "Women's Health"} · <strong>Duration:</strong> {prepDays}
              </div>
              <div style={{ marginBottom: "0.4rem" }}>
                <strong>What to carry:</strong> Photo ID, MCP card (if pregnant), past lab reports, and current tablets/prescriptions.
              </div>
              <strong>Questions to ask your Doctor / ANM:</strong>
              <ul style={{ margin: "0.35rem 0 0 1.1rem", padding: 0, fontSize: "0.88rem" }}>
                {pickedSymptoms.length > 0 ? (
                  pickedSymptoms.map((s) => <li key={s.id}>{s.question}</li>)
                ) : (
                  <li>What annual preventive screenings (BP, sugar, hemoglobin) do you recommend for my age?</li>
                )}
              </ul>
            </div>

            <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  navigator.clipboard?.writeText(buildVisitSummaryText());
                  showToast("Visit card copied! Ready to share or print.");
                }}
              >
                <ClipboardCopy size={14} /> Copy Summary
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setQuestion(buildVisitSummaryText());
                  setSubtab("qa");
                  showToast("Loaded summary into Private Facilitator Q&A!");
                }}
              >
                <Send size={14} /> Send to Facilitator
              </button>
              <button type="button" className="btn btn-sage btn-sm" onClick={() => setSubtab("clinics")}>
                <Building2 size={14} /> Book Clinic Slot
              </button>
            </div>
          </div>
        </div>
      )}

      {subtab === "clinics" && (
        <>
          <section className="nearby-clinics-panel card">
            <div className="nearby-heading">
              <div>
                <span className="nearby-eyebrow"><Compass size={14} /> LOCATION-AWARE DIRECTORY</span>
                <h2>Find care around you</h2>
                <p className="muted">Discover mapped clinics, hospitals, and doctors near your current location.</p>
              </div>
              <div className="nearby-toolbar">
                <label className="nearby-radius"><span>Within</span><select className="input" value={searchRadiusKm} onChange={(event) => { setSearchRadiusKm(Number(event.target.value)); setLocationStatus("idle"); setLocationMessage("Search radius changed. Refresh nearby results to update the map."); }}><option value={3}>3 km</option><option value={5}>5 km</option><option value={10}>10 km</option></select></label>
                <button type="button" className="btn btn-primary" onClick={findNearbyClinics} disabled={locationStatus === "loading"}>
                  <LocateFixed size={16} className={locationStatus === "loading" ? "location-spin" : ""} />
                  {locationStatus === "loading" ? "Finding nearby care…" : userLocation ? "Refresh nearby" : "Use my location"}
                </button>
              </div>
            </div>
            <p className="location-privacy"><Lock size={13} /> Your browser asks before sharing your location. Coordinates are used for this search and map only, are not saved by SakhiCare, and are sent to OpenStreetMap to find and display nearby listings.</p>
            {locationMessage && <div className={`location-status ${locationStatus}`} role="status">{locationStatus === "loading" && <span className="location-pulse" />}{locationMessage}</div>}

            {locationStatus === "ready" && filteredNearbyClinics.length > 0 && userLocation && (
              <div className="nearby-results">
                <div className="nearby-map" aria-label="Approximate map preview of nearby healthcare listings">
                  <iframe title="OpenStreetMap map around your location" src={nearbyMapUrl(userLocation, searchRadiusKm)} loading="lazy" referrerPolicy="no-referrer" />
                  <div className="map-center-pin" title="Your approximate search center"><LocateFixed size={17} /></div>
                  {filteredNearbyClinics.slice(0, 14).map((clinic, index) => <button key={clinic.clinicId} type="button" title={`${clinic.name} · ${clinic.distanceKm.toFixed(1)} km`} aria-label={`Show ${clinic.name}`} className={`map-clinic-pin ${selectedNearbyId === clinic.clinicId ? "selected" : ""}`} style={{ ...nearbyPosition(clinic, userLocation, searchRadiusKm), "--clinic-order": index }} onClick={() => setSelectedNearbyId(clinic.clinicId)}><MapPin size={16} /></button>)}
                  <span className="map-label map-label-north">N ↑</span><span className="map-label map-label-center">Search area</span>
                  <span className="map-caption">Approximate positions · straight-line range</span>
                </div>
                <div className="nearby-list">
                  {filteredNearbyClinics.slice(0, 8).map((clinic, index) => (
                    <article key={clinic.clinicId} className={`nearby-result-card ${selectedNearbyId === clinic.clinicId ? "active" : ""}`} style={{ "--clinic-order": index }} onMouseEnter={() => setSelectedNearbyId(clinic.clinicId)}>
                      <div className="nearby-result-top"><span className="nearby-rank">{String(index + 1).padStart(2, "0")}</span><span className="nearby-distance">{clinic.distanceKm < 1 ? `${Math.round(clinic.distanceKm * 1000)} m` : `${clinic.distanceKm.toFixed(1)} km`}</span></div>
                      <h3>{clinic.name}</h3>
                      <p className="muted">{clinic.type.replaceAll("_", " ")}{clinic.address ? ` · ${clinic.address}` : " · Address not listed"}</p>
                      <p className="nearby-hours"><Clock size={13} /> {clinic.hours}</p>
                      <div className="nearby-tags">{clinic.open24x7 && <span className="badge badge-sage">24/7 listed</span>}{clinic.freeCare && <span className="badge badge-plum">Free care listed</span>}<span className="badge">OSM community listing</span></div>
                      <div className="nearby-actions">
                        <a className="btn btn-primary btn-sm" href={`https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${userLocation.lat}%2C${userLocation.lon}%3B${clinic.lat}%2C${clinic.lon}`} target="_blank" rel="noreferrer"><Navigation size={13} /> Directions</a>
                        {clinic.phone && <a className="btn btn-secondary btn-sm" href={`tel:${clinic.phone}`}><PhoneCall size={13} /> Call</a>}
                        <a className="nearby-source-link" href={clinic.sourceUrl} target="_blank" rel="noreferrer">View listing</a>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}
            {locationStatus === "ready" && filteredNearbyClinics.length === 0 && <p className="nearby-empty">No mapped listings match these filters. Clear the filters or explore OpenStreetMap directly.</p>}
            <div className="osm-attribution">Map preview uses community-maintained OpenStreetMap data. Listings may be incomplete or outdated; confirm details with the provider. <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a></div>
          </section>

          <div className="card" style={{ marginBottom: "1.15rem" }}>
            <div className="grid-3" style={{ alignItems: "end" }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label htmlFor="clinic-search">Search Clinic, Area, or Service</label>
                <div style={{ position: "relative" }}>
                  <Search size={15} style={{ position: "absolute", left: "11px", top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
                  <input
                    id="clinic-search"
                    type="text"
                    placeholder="e.g., ANC, Hemoglobin, BP, Central Block..."
                    value={clinicQuery}
                    onChange={(e) => setClinicQuery(e.target.value)}
                    style={{ paddingLeft: "2.1rem" }}
                  />
                </div>
              </div>
              <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer", paddingBottom: "0.45rem" }}>
                <input type="checkbox" checked={freeOnly} onChange={(e) => setFreeOnly(e.target.checked)} />
                <span>Free Government Care Only</span>
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer", paddingBottom: "0.45rem" }}>
                <input type="checkbox" checked={open24} onChange={(e) => setOpen24(e.target.checked)} />
                <span>Open 24×7 Emergency Care</span>
              </label>
            </div>
          </div>

          <div className="sample-directory-heading"><div><span className="nearby-eyebrow"><Building2 size={14} /> SAKHICARE DEMO DATA</span><h2>Sample clinic directory</h2><p className="muted">Illustrative entries for demonstrating search, bookings, and callbacks. They are not confirmed real-world locations.</p></div><span className="badge badge-gold">Sample listings</span></div>

          <div className="grid-2">
            {filteredClinics.length ? (
              filteredClinics.map((c, index) => {
                const isSaved = savedClinics.includes(c.clinicId);
                const isSample = /^clinic-\d+$/.test(c.clinicId);
                return (
                  <div key={c.clinicId} className="card card-interactive clinic-card-reveal" style={{ "--clinic-order": index }}>
                    <div className="section-header" style={{ marginBottom: "0.45rem" }}>
                      <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                        <span className={`badge ${isSample ? "badge-gold" : "badge-sage"}`}>
                          {isSample ? <><MapPin size={12} /> Sample</> : <><ShieldCheck size={12} /> Verified</>}
                        </span>
                        {c.freeCare && <span className="badge badge-plum">Free Care</span>}
                        {c.open24x7 && <span className="badge badge-coral">24×7 Open</span>}
                      </div>
                      {!isSample && <span className="badge tabular"><MapPin size={12} /> {c.distanceKm} km listed</span>}
                    </div>
                    <h3>{c.name}</h3>
                    <p className="muted" style={{ display: "flex", alignItems: "center", gap: "0.35rem", flexWrap: "wrap" }}>
                      <span>{c.type} · {c.district}</span>
                      <span>·</span>
                      <Clock size={13} /> <span>{c.hours}</span>
                    </p>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", margin: "0.55rem 0" }}>
                      {c.services.map((s) => (
                        <span key={s} className="badge">
                          {s}
                        </span>
                      ))}
                    </div>
                    <p className="muted" style={{ fontSize: "0.85rem" }}>
                      {c.notes}
                    </p>
                    <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", marginTop: "0.65rem" }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setBookingClinic(c)}
                      >
                        <CalendarPlus size={14} /> Book Slot / Callback
                      </button>
                      <a className="btn btn-secondary btn-sm" href={`tel:${c.phone}`}>
                        <PhoneCall size={14} /> Call {c.phone}
                      </a>
                      <button
                        type="button"
                        className={`btn btn-sm ${isSaved ? "btn-sage" : "btn-secondary"}`}
                        onClick={() => toggleSaveClinic(c.clinicId, c.name)}
                      >
                        <CheckCircle2 size={14} /> {isSaved ? "Saved" : "Save"}
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="card">
                <p className="muted">No facilities matched those filters. Try clearing a filter.</p>
              </div>
            )}
          </div>

          {bookings.length > 0 && (
            <div className="card" style={{ marginTop: "1.25rem" }}>
              <h3>My Confirmed Clinic Bookings ({bookings.length})</h3>
              <div className="grid-2" style={{ marginTop: "0.75rem" }}>
                {bookings.map((b) => (
                  <div key={b.appointmentId} className="card-soft">
                    <div className="post-meta">
                      <span className="badge badge-sage tabular">{b.bookingCode}</span>
                      <span className="badge badge-plum">{b.gender === "men" ? "Men" : "Women"}</span>
                    </div>
                    <strong>{b.clinicName}</strong>
                    <div className="muted" style={{ fontSize: "0.86rem" }}>
                      {b.visitType} · {b.preferredDate} ({b.timeSlot})
                    </div>
                    <div className="muted" style={{ fontSize: "0.82rem" }}>
                      Name/Alias: {b.patientAlias}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {subtab === "qa" && (
        <>
          <div className="grid-2" style={{ alignItems: "start" }}>
            <div className="card">
              <div className="section-header">
                <h3 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                  <Lock size={17} color="var(--plum)" /> Ask a Trained Facilitator Privately
                </h3>
                <span className="badge badge-plum">Confidential Alias</span>
              </div>
              <p className="muted">
                Submit personal questions privately without sharing your real name or phone number. You'll receive a tracking code to check your facilitator's reply anytime.
              </p>

              <form onSubmit={submitPrivateQuestion}>
                <div className="grid-2">
                  <div className="form-group">
                    <label htmlFor="qa-alias">Private Alias (Nickname)</label>
                    <input id="qa-alias" type="text" value={alias} onChange={(e) => setAlias(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label htmlFor="qa-category">Topic</label>
                    <select id="qa-category" className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
                      <option value="Menstrual Health">Menstrual Health</option>
                      <option value="Pregnancy & Maternal">Pregnancy &amp; Maternal</option>
                      <option value="Men's Heart & Vitality">Men's Heart &amp; Vitality</option>
                      <option value="Nutrition & Anemia">Nutrition &amp; Anemia</option>
                      <option value="Mental Wellness & Safety">Mental Wellness &amp; Safety</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label htmlFor="qa-question">Your Private Question</label>
                  <textarea
                    id="qa-question"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Write freely and safely. A trained facilitator will respond thoughtfully."
                  />
                </div>
                <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.9rem", cursor: "pointer", fontSize: "0.88rem" }}>
                  <input type="checkbox" checked={allowPublic} onChange={(e) => setAllowPublic(e.target.checked)} />
                  <span>Allow my question &amp; answer to help others anonymously (without my alias).</span>
                </label>
                <button type="submit" className="btn btn-primary">
                  Send Confidentially
                </button>
              </form>

              {submittedQ && (
                <div className="card-soft" style={{ marginTop: "1rem", borderColor: "var(--sage)", background: "var(--sage-soft)" }}>
                  <strong>Submitted Privately</strong>
                  <div>
                    Save your tracking code: <strong className="tabular" style={{ fontSize: "1.05rem" }}>{submittedQ.trackingCode}</strong>
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: "grid", gap: "1rem" }}>
              <div className="card">
                <h3>Check Your Private Reply</h3>
                <p className="muted">
                  Enter your tracking code (try <code>SKH-4821</code> or your newly generated code):
                </p>
                <form onSubmit={handleLookup} style={{ display: "flex", gap: "0.5rem" }}>
                  <input
                    type="text"
                    placeholder="e.g., SKH-4821"
                    value={lookupCode}
                    onChange={(e) => setLookupCode(e.target.value)}
                  />
                  <button type="submit" className="btn btn-secondary">
                    Check
                  </button>
                </form>

                {lookedUpQ && (
                  <div className="card-soft" style={{ marginTop: "0.85rem" }}>
                    <div className="post-meta">
                      <span className="badge badge-plum">{lookedUpQ.category}</span>
                      <span className={`badge ${lookedUpQ.status === "answered" ? "badge-sage" : "badge-gold"}`}>
                        {lookedUpQ.status.toUpperCase()}
                      </span>
                    </div>
                    <p>
                      <strong>Q:</strong> {lookedUpQ.question}
                    </p>
                    {lookedUpQ.answer ? (
                      <p style={{ margin: 0 }}>
                        <strong>{lookedUpQ.facilitatorName || "Facilitator"}:</strong> {lookedUpQ.answer}
                      </p>
                    ) : (
                      <p className="muted" style={{ margin: 0 }}>
                        Waiting for a trained facilitator to reply.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="card">
                <div className="section-header">
                  <h3 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                    <UserCheck size={18} color="var(--sage)" /> Trained Facilitator Desk
                  </h3>
                  {state.user?.role === "facilitator" ? (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={loadFacilitatorQueue}>
                      {facilitatorInbox ? "Refresh Queue" : "Open Queue"}
                    </button>
                  ) : (
                    <button type="button" className="btn btn-sage btn-sm" onClick={onOpenAuth}>
                      Facilitator Sign In
                    </button>
                  )}
                </div>
                <p className="muted" style={{ fontSize: "0.85rem" }}>
                  {state.user?.role === "facilitator"
                    ? `Signed in as ${state.user.name} (Verified Facilitator). Review and reply to confidential questions below.`
                    : "Role-protected queue: sign in with a Facilitator account (1-click Kavita Didi demo) to answer pending questions."}
                </p>

                {facilitatorInbox &&
                  facilitatorInbox.slice(0, 4).map((q) => (
                    <div key={q.questionId} className="card-soft" style={{ marginBottom: "0.65rem" }}>
                      <div className="post-meta">
                        <strong>
                          {q.trackingCode} · {q.alias}
                        </strong>
                        <span className={`badge ${q.status === "answered" ? "badge-sage" : "badge-gold"}`}>{q.status}</span>
                      </div>
                      <p style={{ fontSize: "0.89rem" }}>{q.question}</p>
                      {q.status === "pending" ? (
                        <div style={{ display: "flex", gap: "0.4rem" }}>
                          <input
                            type="text"
                            placeholder="Write facilitator reply..."
                            value={replyInputs[q.questionId] || ""}
                            onChange={(e) => setReplyInputs((prev) => ({ ...prev, [q.questionId]: e.target.value }))}
                          />
                          <button type="button" className="btn btn-sage btn-sm" onClick={() => sendFacilitatorReply(q.questionId)}>
                            Reply
                          </button>
                        </div>
                      ) : (
                        <div className="muted" style={{ fontSize: "0.84rem" }}>
                          Answered by {q.facilitatorName || "Facilitator"}
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          </div>

          <div className="card" style={{ marginTop: "1.15rem" }}>
            <h3>Anonymized Community Q&amp;A Library</h3>
            <div className="grid-2" style={{ marginTop: "0.75rem" }}>
              {state.publicQuestions.map((q) => (
                <div key={q.questionId} className="card-soft">
                  <span className="badge badge-plum">{q.category}</span>
                  <p style={{ marginTop: "0.45rem" }}>
                    <strong>Q:</strong> {q.question}
                  </p>
                  <p className="muted" style={{ margin: 0 }}>
                    <strong>{q.facilitatorName || "Trained Facilitator"}:</strong> {q.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {bookingClinic && (
        <div className="modal" role="dialog" aria-modal="true">
          <div className="modal-backdrop" onClick={() => setBookingClinic(null)} />
          <div className="modal-card">
            <div className="modal-header">
              <h3>Book Visit / Callback · {bookingClinic.name}</h3>
              <button type="button" className="icon-btn" onClick={() => setBookingClinic(null)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleBookAppointment}>
              <div className="grid-2">
                <div className="form-group">
                  <label htmlFor="bk-alias">Patient Name or Alias</label>
                  <input id="bk-alias" type="text" required value={bookingAlias} onChange={(e) => setBookingAlias(e.target.value)} />
                </div>
                <div className="form-group">
                  <label htmlFor="bk-type">Service Needed</label>
                  <select id="bk-type" className="input" value={bookingVisitType} onChange={(e) => setBookingVisitType(e.target.value)}>
                    {bookingClinic.services.map((srv) => (
                      <option key={srv} value={srv}>{srv}</option>
                    ))}
                    <option value="Routine Checkup & Screening">Routine Checkup &amp; Screening</option>
                  </select>
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label htmlFor="bk-date">Preferred Date</label>
                  <input id="bk-date" type="date" required value={bookingDate} onChange={(e) => setBookingDate(e.target.value)} />
                </div>
                <div className="form-group">
                  <label htmlFor="bk-slot">Time Slot</label>
                  <select id="bk-slot" className="input" value={bookingSlot} onChange={(e) => setBookingSlot(e.target.value)}>
                    <option value="9:00 AM – 11:00 AM">9:00 AM – 11:00 AM</option>
                    <option value="11:00 AM – 1:00 PM">11:00 AM – 1:00 PM</option>
                    <option value="3:00 PM – 5:00 PM">3:00 PM – 5:00 PM</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="bk-notes">Optional Note for ASHA/Clinic Desk</label>
                <input id="bk-notes" type="text" value={bookingNotes} onChange={(e) => setBookingNotes(e.target.value)} placeholder="e.g., First ANC visit / BP checkup" />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={bookingBusy}>
                {bookingBusy ? "Booking..." : "Confirm Visit Booking (+10 pts)"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
