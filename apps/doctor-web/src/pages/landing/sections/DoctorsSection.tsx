import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  CalendarCheck,
  Star,
  Linkedin,
  Instagram,
  Facebook,
  Twitter,
  Youtube,
} from 'lucide-react';
import { mockDoctors } from '@/mocks/doctors.mock';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.12, delayChildren: 0.15 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 40 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
};

function DoctorCard({ doctor }: { doctor: (typeof mockDoctors)[0] }) {
  const [hovered, setHovered] = useState(false);

  return (
    <motion.div
      variants={cardVariants}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group relative"
    >
      <div
        className={`relative overflow-hidden rounded-3xl transition-all duration-500 ${
          hovered
            ? 'shadow-2xl shadow-primary-200/50 ring-2 ring-primary-400'
            : 'shadow-md shadow-gray-200/40 ring-1 ring-gray-100'
        }`}
      >
        {/* Image */}
        <div className="relative aspect-[3/4] overflow-hidden bg-gradient-to-b from-gray-100 to-gray-50">
          <img
            src={doctor.avatar}
            alt={`Dr ${doctor.firstName} ${doctor.lastName}`}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
          />

          {/* Gradient overlay on hover */}
          <div
            className={`absolute inset-0 bg-gradient-to-t from-primary-900/80 via-primary-900/20 to-transparent transition-opacity duration-500 ${
              hovered ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {/* Rating badge - always visible */}
          <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold backdrop-blur-sm">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            {doctor.rating.toFixed(1)}
          </div>

          {/* Available badge */}
          {doctor.available && (
            <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-emerald-500 px-3 py-1">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
              <span className="text-[10px] font-bold text-white">Disponible</span>
            </div>
          )}

          {/* CTA on hover */}
          <AnimatePresence>
            {hovered && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ duration: 0.3 }}
                className="absolute bottom-20 left-0 right-0 flex justify-center"
              >
                <button className="flex items-center gap-2 rounded-full bg-gradient-to-r from-cyan-500 to-primary-500 px-7 py-3 text-sm font-bold text-white shadow-xl shadow-primary-500/40 transition-transform hover:scale-105">
                  <CalendarCheck className="h-4 w-4" />
                  Prendre RDV
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Info bar */}
        <div
          className={`flex items-center justify-between px-5 py-4 transition-colors duration-500 ${
            hovered ? 'bg-gradient-to-r from-primary-50 to-white' : 'bg-white'
          }`}
        >
          <div className="min-w-0">
            <h3 className="truncate font-display text-base font-bold text-gray-900">
              Dr {doctor.firstName} {doctor.lastName}
            </h3>
            <p className={`text-sm font-medium transition-colors ${hovered ? 'text-cyan-600' : 'text-primary-500'}`}>
              {doctor.specialty}
            </p>
          </div>
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all duration-400 ${
              hovered
                ? 'bg-gradient-to-br from-cyan-500 to-primary-500 shadow-lg shadow-primary-300/40'
                : 'bg-gray-100'
            }`}
          >
            <ArrowRight className={`h-4 w-4 transition-all duration-400 ${hovered ? 'translate-x-0.5 text-white' : 'text-gray-400'}`} />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function DoctorsSection() {
  return (
    <section id="medecins" className="relative bg-gray-50/50 py-24 lg:py-32">
      {/* Subtle background */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-32 top-20 h-[400px] w-[400px] rounded-full bg-cyan-50/60 blur-3xl" />
        <div className="absolute -right-32 bottom-20 h-[350px] w-[350px] rounded-full bg-primary-50/40 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header row */}
        <div className="mb-16 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.5 }}
          >
            <span className="mb-4 inline-block rounded-full bg-primary-100 px-4 py-1.5 text-sm font-semibold text-primary-700">
              Notre Équipe
            </span>
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#0c1445] sm:text-4xl lg:text-5xl">
              Nos Spécialistes{' '}
              <span className="text-primary-600">Certifiés</span>
            </h2>
            <p className="mt-3 max-w-md text-base text-gray-500">
              Des professionnels rigoureusement sélectionnés, à votre service 24h/24.
            </p>
          </motion.div>

          <motion.a
            href="#contact"
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3 }}
            className="group flex shrink-0 items-center gap-2 rounded-full bg-gradient-to-r from-cyan-500 to-primary-600 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-primary-400/20 transition-all hover:shadow-xl hover:shadow-primary-400/30"
          >
            Voir tous
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </motion.a>
        </div>

        {/* Cards */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
        >
          {mockDoctors.slice(0, 4).map((doctor) => (
            <DoctorCard key={doctor.id} doctor={doctor} />
          ))}
        </motion.div>

        {/* Social bar */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.6 }}
          className="mt-14 flex items-center justify-center gap-4"
        >
          {[Linkedin, Instagram, Facebook, Twitter, Youtube].map((Icon, i) => (
            <a
              key={i}
              href="#"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-gray-400 shadow-sm ring-1 ring-gray-100 transition-all hover:bg-primary-500 hover:text-white hover:shadow-lg hover:shadow-primary-200/40 hover:ring-primary-400"
            >
              <Icon className="h-4.5 w-4.5" />
            </a>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
