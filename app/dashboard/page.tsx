"use client";
import Link from 'next/link';
import { useAuth } from '../../context/AuthContext';
import { useBina } from '../../context/BinaContext';
import StatusBadge from '../../components/StatusBadge';

const btn = 'px-4 py-1.5 font-bold rounded-full transition text-xs';

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const { listings, loading, error, completeListing, cancelBooking, deleteListing } = useBina();

  if (authLoading) return <p className="text-center text-earth my-16">Chargement…</p>;

  if (!user) {
    return (
      <div className="max-w-xl mx-auto my-16 p-8 bg-white rounded-3xl border border-pale-leaf text-center">
        <p className="text-earth mb-6">Connectez-vous pour voir votre tableau de bord.</p>
        <Link href="/login" className="px-6 py-3 bg-forest text-sand font-bold rounded-full">Se connecter</Link>
      </div>
    );
  }

  const isFoyer = user.role === 'foyer';
  const mine = listings.filter((l) => (isFoyer ? l.isMine : l.bookedByMe));
  const count = (status: string) => mine.filter((l) => l.status === status).length;
  const total = mine.filter((l) => l.status === 'Collecté').reduce((sum, l) => sum + l.gain, 0);

  const stats = [
    { label: 'En attente', value: count('En attente') },
    { label: 'Réservées', value: count('Réservé') },
    { label: 'Collectées', value: count('Collecté') },
    { label: isFoyer ? 'Gains reçus' : 'Montant payé', value: `${total.toFixed(2)} TND` },
  ];

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <h1 className="font-heading text-3xl md:text-4xl text-forest font-bold mb-2">Tableau de bord</h1>
      <p className="text-earth mb-8">
        {isFoyer ? 'Vos annonces publiées.' : 'Les lots que vous avez réservés.'}
      </p>

      {error && <div className="bg-red-50 text-red-700 border border-red-200 p-3 rounded-xl text-sm font-bold mb-6">{error}</div>}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
        {stats.map((s) => (
          <div key={s.label} className="bg-white p-5 rounded-2xl border border-pale-leaf shadow-sm">
            <p className="text-sm text-earth font-bold">{s.label}</p>
            <p className="font-heading text-3xl text-forest font-bold">{s.value}</p>
          </div>
        ))}
      </div>

      {loading ? (
        <p className="text-earth">Chargement des annonces…</p>
      ) : mine.length === 0 ? (
        <div className="bg-white p-8 rounded-2xl border border-pale-leaf text-center">
          <p className="text-earth mb-4">{isFoyer ? 'Aucune annonce pour le moment.' : 'Aucune réservation pour le moment.'}</p>
          <Link href={isFoyer ? '/publish' : '/pickups'} className="px-6 py-3 bg-yellow text-ink font-bold rounded-full">
            {isFoyer ? 'Publier une annonce' : 'Trouver des collectes'}
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-pale-leaf shadow-sm overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-pale-leaf text-forest">
              <tr>
                <th className="p-4">Matière</th>
                <th className="p-4">Quantité</th>
                <th className="p-4">Lieu</th>
                <th className="p-4">Créneau</th>
                {!isFoyer && <th className="p-4">Contact</th>}
                <th className="p-4">Statut</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>
            <tbody>
              {mine.map((item) => (
                <tr key={item.id} className="border-t border-pale-leaf">
                  <td className="p-4 font-bold text-forest">{item.material}</td>
                  <td className="p-4">{item.qty}</td>
                  <td className="p-4">{item.district}{item.address && ` — ${item.address}`}</td>
                  <td className="p-4">{item.slot}</td>
                  {!isFoyer && <td className="p-4">{item.owner}<br />{item.phone}</td>}
                  <td className="p-4"><StatusBadge status={item.status} /></td>
                  <td className="p-4">
                    <div className="flex flex-wrap gap-2">
                      {/* Foyer : supprimer une annonce libre */}
                      {isFoyer && item.status === 'En attente' && (
                        <button type="button"
                          onClick={() => { if (confirm('Supprimer cette annonce ?')) deleteListing(item.id); }}
                          className={`${btn} border-2 border-red-300 text-red-700 hover:bg-red-50`}>
                          Supprimer
                        </button>
                      )}
                      {/* Collecteur : valider la collecte */}
                      {!isFoyer && item.status === 'Réservé' && (
                        <button type="button" onClick={() => completeListing(item.id)}
                          className={`${btn} bg-yellow text-ink hover:opacity-90`}>
                          Marquer collecté
                        </button>
                      )}
                      {/* Les deux : annuler une réservation */}
                      {item.status === 'Réservé' && (
                        <button type="button" onClick={() => cancelBooking(item.id)}
                          className={`${btn} border-2 border-earth text-earth hover:bg-sand`}>
                          Annuler la réservation
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}