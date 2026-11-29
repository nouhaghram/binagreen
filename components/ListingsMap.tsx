"use client";
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import type { Listing } from '../context/BinaContext';
import { REFERENCE_POINT } from '../lib/geo';

interface Props {
  listings: Listing[];
  activeId: number | null;
  onSelect: (id: number) => void;
}

// Pastille personnalisée (le style est dans globals.css : .bina-pin)
function pinIcon(item: Listing, selected: boolean) {
  return L.divIcon({
    className: '',
    html: `<div class="bina-pin${selected ? ' bina-pin-active' : ''}">${item.material} • ${item.gain} TND</div>`,
    iconSize: [0, 0],
  });
}

export default function ListingsMap({ listings, activeId, onSelect }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelect);

  // Garde toujours la dernière version de onSelect, sans recréer la carte
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // 1) Création de la carte à l'affichage, suppression propre quand la page est cachée
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = L.map(container, { scrollWheelZoom: true }).setView(REFERENCE_POINT, 11);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    markersRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove(); // libère complètement le conteneur
      markersRef.current = null;
    };
  }, []);

  // 2) Mise à jour des pastilles quand les annonces ou la sélection changent
  useEffect(() => {
    const layer = markersRef.current;
    if (!layer) return;

    layer.clearLayers();
    for (const item of listings) {
      L.marker([item.lat, item.lng], { icon: pinIcon(item, item.id === activeId) })
        .on('click', () => onSelectRef.current(item.id))
        .addTo(layer);
    }
  }, [listings, activeId]);

  return <div ref={containerRef} className="h-full w-full" />;
}