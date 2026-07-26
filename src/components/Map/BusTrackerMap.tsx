import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useApp } from '../../context/AppContext';
import { Bus, BusStop } from '../../types';
import { Bus as BusIcon, Phone, UserCheck, MapPin, Clock, Gauge, ShieldAlert, X } from 'lucide-react';

interface BusTrackerMapProps {
  height?: string;
  showTraffic?: boolean;
  replayPath?: { lat: number; lng: number }[];
}

export const BusTrackerMap: React.FC<BusTrackerMapProps> = ({
  height = 'calc(100vh - 80px)',
  showTraffic = true,
  replayPath,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const busMarkersRef = useRef<Map<string, L.Marker>>(new Map());
  const stopMarkersRef = useRef<Map<string, L.Marker>>(new Map());
  const polylineRef = useRef<L.Polyline | null>(null);
  const replayPolylineRef = useRef<L.Polyline | null>(null);

  const {
    buses,
    routes,
    selectedBusId,
    setSelectedBusId,
    selectedRouteId,
    selectedStopId,
    setSelectedStopId,
    currentUser,
    busAttendanceList,
  } = useApp();

  const [activePopupBus, setActivePopupBus] = useState<Bus | null>(null);

  const selectedBus = buses.find((b) => b.id === selectedBusId) || buses[0];
  const activeRoute = routes.find((r) => r.id === (selectedBus?.routeId || selectedRouteId)) || routes[0];

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialLat = selectedBus?.currentLocation.lat || 10.0572;
    const initialLng = selectedBus?.currentLocation.lng || 76.6214;

    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLng],
      zoom: 14,
      zoomControl: false,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    }).addTo(map);

    L.control.zoom({ position: 'topright' }).addTo(map);

    // Prominent Permanent Marker for MBITS Engineering College Campus
    const mbitsCampusHtml = `
      <div class="relative group cursor-pointer z-[500]">
        <div class="absolute -inset-2 bg-indigo-600/30 rounded-full animate-ping"></div>
        <div class="px-3 py-1.5 bg-indigo-900 border-2 border-amber-400 text-white rounded-2xl shadow-2xl flex items-center gap-2 transform transition-transform duration-300 hover:scale-110">
          <span class="text-base">🏫</span>
          <div class="text-left leading-tight">
            <div class="font-black text-xs text-amber-300 whitespace-nowrap">MBITS College Campus</div>
            <div class="text-[9px] text-indigo-200 font-semibold whitespace-nowrap">Nellimattom, Kothamangalam</div>
          </div>
        </div>
      </div>
    `;

    const mbitsCampusIcon = L.divIcon({
      html: mbitsCampusHtml,
      className: 'mbits-campus-marker',
      iconSize: [180, 40],
      iconAnchor: [90, 20],
    });

    L.marker([10.0572, 76.6214], { icon: mbitsCampusIcon })
      .addTo(map)
      .bindPopup(`
        <div class="p-2 font-sans">
          <h4 class="font-extrabold text-slate-950 text-sm">🏫 Mar Baselios Institute of Technology & Science (MBITS)</h4>
          <p class="text-xs text-slate-950 font-bold mt-1">Main College Campus & Transport Terminal</p>
          <p class="text-[10px] text-slate-900 font-extrabold mt-0.5">Nellimattom P.O., Kothamangalam, Ernakulam, Kerala</p>
        </div>
      `);

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update Route Polyline & Stops
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !activeRoute) return;

    // Clear previous stop markers
    stopMarkersRef.current.forEach((marker) => marker.remove());
    stopMarkersRef.current.clear();

    if (polylineRef.current) {
      polylineRef.current.remove();
      polylineRef.current = null;
    }

    // Draw route polyline
    const latLngs: [number, number][] = activeRoute.stops.map((s) => [s.lat, s.lng]);
    polylineRef.current = L.polyline(latLngs, {
      color: activeRoute.color || '#3B82F6',
      weight: 5,
      opacity: 0.85,
    }).addTo(map);

    const currentNextStopIndex = activeRoute.stops.findIndex((s) => s.id === selectedBus?.nextStopId);

    // Draw Stop Markers with Color Coding:
    // 🟢 Green -> Completed Stop
    // 🟡 Yellow -> Current Stop
    // 🔵 Blue (Pulsing) -> Next Stop
    // ⚪ Gray -> Remaining Stops
    // 🏫 MBITS Campus -> Campus Marker
    activeRoute.stops.forEach((stop: BusStop, index: number) => {
      const isFav = currentUser.favoriteStops?.includes(stop.id);
      const isSelected = selectedStopId === stop.id;
      const isCampus = stop.name.toLowerCase().includes('mbits');

      let badgeBg = 'bg-slate-400 text-white';
      let badgeLabel = `${index + 1}`;
      let isNext = false;

      if (isCampus) {
        badgeBg = 'bg-indigo-600 ring-2 ring-indigo-300 text-white font-extrabold';
        badgeLabel = '🏫';
      } else if (currentNextStopIndex >= 0) {
        if (index < currentNextStopIndex) {
          // Completed stop -> Green 🟢
          badgeBg = 'bg-emerald-500 text-white border-emerald-600';
          badgeLabel = '✓';
        } else if (index === currentNextStopIndex) {
          // Next Stop -> Blue 🔵 (Highlighted / Pulsing)
          badgeBg = 'bg-blue-600 ring-4 ring-blue-300 text-white font-black animate-pulse';
          isNext = true;
        } else if (index === currentNextStopIndex - 1) {
          // Current Stop -> Yellow 🟡
          badgeBg = 'bg-amber-400 text-slate-900 border-amber-500 font-extrabold';
        } else {
          // Upcoming -> Gray ⚪
          badgeBg = 'bg-slate-300 text-slate-700 border-slate-400';
        }
      }

      const stopHtml = `
        <div class="relative group cursor-pointer transition-transform duration-200 hover:scale-110">
          <div class="w-8 h-8 rounded-full ${badgeBg} flex items-center justify-center font-bold text-xs shadow-md border-2 border-white">
            ${badgeLabel}
          </div>
          ${
            isFav
              ? '<div class="absolute -top-1 -right-1 bg-amber-400 text-amber-950 text-[10px] rounded-full w-4 h-4 flex items-center justify-center font-bold shadow">★</div>'
              : ''
          }
          <div class="absolute top-9 left-1/2 -translate-x-1/2 whitespace-nowrap bg-slate-900/95 text-white text-[11px] font-bold px-2 py-0.5 rounded shadow pointer-events-none ${
            isNext ? 'ring-2 ring-blue-400' : ''
          }">
            ${isNext ? '🔵 NEXT: ' : ''}${stop.name}
          </div>
        </div>
      `;

      const customIcon = L.divIcon({
        html: stopHtml,
        className: 'custom-stop-marker',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const marker = L.marker([stop.lat, stop.lng], { icon: customIcon }).addTo(map);
      marker.on('click', () => {
        setSelectedStopId(stop.id);
      });

      stopMarkersRef.current.set(stop.id, marker);
    });
  }, [activeRoute, selectedStopId, selectedBus, currentUser.favoriteStops, showTraffic]);

  // Render Replay Path if present
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (replayPolylineRef.current) {
      replayPolylineRef.current.remove();
      replayPolylineRef.current = null;
    }

    if (replayPath && replayPath.length > 0) {
      const points: [number, number][] = replayPath.map((p) => [p.lat, p.lng]);
      replayPolylineRef.current = L.polyline(points, {
        color: '#EC4899',
        weight: 6,
        opacity: 0.9,
      }).addTo(map);

      map.fitBounds(replayPolylineRef.current.getBounds(), { padding: [40, 40] });
    }
  }, [replayPath]);

  // Update Bus Vehicle Markers & Marker Click Popup
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    buses.forEach((bus: Bus) => {
      const isSelected = selectedBusId === bus.id;
      let marker = busMarkersRef.current.get(bus.id);

      const isOffRoute = bus.status === 'off_route';
      const isDelayed = bus.status === 'delayed';
      const isBreakdown = bus.status === 'breakdown';

      let statusBg = 'bg-emerald-500';
      if (isOffRoute) statusBg = 'bg-rose-600 animate-pulse';
      if (isDelayed) statusBg = 'bg-amber-500';
      if (isBreakdown) statusBg = 'bg-rose-600';

      const busHtml = `
        <div class="relative cursor-pointer group transition-all duration-300">
          ${
            isSelected || isOffRoute
              ? `<div class="absolute -inset-2 ${isOffRoute ? 'bg-rose-600/40' : 'bg-indigo-500/30'} rounded-full animate-ping"></div>`
              : ''
          }
          <div class="w-12 h-12 ${isOffRoute ? 'bg-rose-600 ring-4 ring-rose-400' : 'bg-slate-900'} ${
            isSelected ? 'ring-4 ring-indigo-500 scale-110' : 'ring-2 ring-white'
          } text-white rounded-2xl shadow-2xl flex flex-col items-center justify-center relative overflow-hidden transition-transform duration-300 hover:scale-110">
            <span class="font-black text-xs tracking-tight">${bus.busNumber}</span>
            <div class="w-full h-1.5 ${statusBg} mt-0.5"></div>
          </div>
          
          <!-- Speed Badge -->
          <div class="absolute -top-2 -right-2 bg-slate-900 text-emerald-400 font-mono text-[9px] font-bold px-1.5 py-0.5 rounded-full border border-slate-700 shadow">
            ${bus.speed} km/h
          </div>

          <!-- Status Indicator -->
          ${isOffRoute ? '<div class="absolute -top-3 -left-2 bg-rose-600 text-white text-[9px] font-black px-1.5 rounded-full shadow animate-bounce">OFF ROUTE</div>' : ''}
          ${isDelayed ? '<div class="absolute -top-3 -left-2 bg-amber-500 text-white text-[9px] font-black px-1.5 rounded-full shadow">DELAY</div>' : ''}

          <!-- Bus Label Popup -->
          <div class="absolute top-13 left-1/2 -translate-x-1/2 whitespace-nowrap bg-white text-slate-800 text-[11px] font-bold px-2 py-0.5 rounded-md shadow-md border border-slate-200 flex items-center gap-1">
            <span class="w-2 h-2 rounded-full ${statusBg}"></span>
            ${bus.driverName.split(' ')[0]}
          </div>
        </div>
      `;

      const customIcon = L.divIcon({
        html: busHtml,
        className: 'custom-bus-marker',
        iconSize: [48, 48],
        iconAnchor: [24, 24],
      });

      if (!marker) {
        marker = L.marker([bus.currentLocation.lat, bus.currentLocation.lng], { icon: customIcon }).addTo(map);
        marker.on('click', () => {
          setSelectedBusId(bus.id);
          setActivePopupBus(bus);
        });
        busMarkersRef.current.set(bus.id, marker);
      } else {
        marker.setLatLng([bus.currentLocation.lat, bus.currentLocation.lng]);
        marker.setIcon(customIcon);
      }
    });
  }, [buses, selectedBusId]);

  // Pan to selected bus
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !selectedBus) return;

    map.panTo([selectedBus.currentLocation.lat, selectedBus.currentLocation.lng], {
      animate: true,
      duration: 1.0,
    });
  }, [selectedBusId]);

  const popupRoute = routes.find((r) => r.id === activePopupBus?.routeId);
  const popupNextStop = popupRoute?.stops.find((s) => s.id === activePopupBus?.nextStopId);
  const todayStr = new Date().toISOString().split('T')[0];
  const boardedCount = activePopupBus
    ? busAttendanceList.filter((a) => a.busNumber === activePopupBus.busNumber && a.date === todayStr).length
    : 0;

  return (
    <div
      className="relative w-full overflow-hidden rounded-2xl border border-slate-200/80 shadow-md bg-slate-100"
      style={{ height }}
    >
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Interactive Bus Details Popup on Marker Click */}
      {activePopupBus && (
        <div className="absolute top-4 left-4 z-[500] max-w-sm w-full bg-white rounded-2xl p-4 shadow-2xl border border-slate-300 text-slate-950 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-slate-950 text-white flex items-center justify-center font-black text-xs">
                {activePopupBus.busNumber}
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-slate-950">{activePopupBus.busNumber}</h4>
                <p className="text-[10px] text-slate-900 font-extrabold">{activePopupBus.registrationNumber}</p>
              </div>
            </div>
            <button
              onClick={() => setActivePopupBus(null)}
              className="text-slate-700 hover:text-black p-1 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-bold">
            <div className="bg-slate-50 p-2 rounded-xl border border-slate-200">
              <span className="block text-[10px] text-slate-900 uppercase font-black">Driver</span>
              <span className="text-slate-950 font-black">{activePopupBus.driverName}</span>
              <span className="block text-[10px] text-indigo-800 font-extrabold">{activePopupBus.driverPhone}</span>
            </div>

            <div className="bg-slate-50 p-2 rounded-xl border border-slate-200">
              <span className="block text-[10px] text-slate-900 uppercase font-black">Representative</span>
              <span className="text-slate-950 font-black">{activePopupBus.repName || 'Rahul Menon'}</span>
            </div>

            <div className="bg-slate-50 p-2 rounded-xl border border-slate-200">
              <span className="block text-[10px] text-slate-900 uppercase font-black">Speed & Status</span>
              <span className="text-emerald-800 font-black">{activePopupBus.speed} km/h</span> •{' '}
              <span className="uppercase text-slate-950 font-black">{activePopupBus.status}</span>
            </div>

            <div className="bg-slate-50 p-2 rounded-xl border border-slate-200">
              <span className="block text-[10px] text-slate-900 uppercase font-black">Boarded Today</span>
              <span className="text-indigo-900 font-black">{boardedCount} Students</span>
            </div>
          </div>

          <div className="text-xs bg-indigo-50 p-2.5 rounded-xl border border-indigo-200 text-slate-950 font-extrabold">
            <strong className="text-black">Next Stop:</strong> {popupNextStop?.name || 'MBITS Main Gate'}
          </div>
        </div>
      )}

      {/* Map Legend */}
      <div className="absolute bottom-4 left-4 z-[400] bg-white px-3.5 py-2.5 rounded-2xl border border-slate-300 shadow-lg text-xs text-slate-950 flex flex-wrap items-center gap-3 hidden sm:flex">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
          <span className="font-extrabold text-slate-950">🟢 Completed</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-amber-400"></span>
          <span className="font-extrabold text-slate-950">🟡 Current Stop</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-blue-600 ring-2 ring-blue-300"></span>
          <span className="font-extrabold text-slate-950">🔵 Next Stop</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-slate-400"></span>
          <span className="font-extrabold text-slate-950">⚪ Upcoming</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-indigo-600"></span>
          <span className="font-extrabold text-slate-950">🏫 MBITS Campus</span>
        </div>
      </div>
    </div>
  );
};
