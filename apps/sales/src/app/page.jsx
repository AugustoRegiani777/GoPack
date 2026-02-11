'use client'

import { useMemo, useRef, useState } from 'react'
import SalesReservationForm from './SalesReservationForm'

export default function Page() {
  const [selectedPackId, setSelectedPackId] = useState(null)
  const formRef = useRef(null)
  const [successOpen, setSuccessOpen] = useState(false)

  const packs = useMemo(() => ([
    {
      id: 'brisa',
      name: 'Pack Brisa',
      price: 40,
      image: '/imagenes/PACK1.png',
      items: [
        { name: 'Sombrilla', qty: 1 },
        { name: 'Snorkel', qty: 2 },
        { name: 'Mochila hielo Medium', qty: 1 },
      ],
    },
    {
      id: 'paddle',
      name: 'Pack Paddle',
      price: 50,
      image: '/imagenes/PACK2.png',
      items: [
        { name: 'Sombrilla', qty: 1 },
        { name: 'Paddle surf 1pax', qty: 1 },
        { name: 'Snorkel', qty: 1 },
        { name: 'Mochila hielo Medium', qty: 1 },
      ],
    },
    {
      id: 'calas',
      name: 'Pack Calas',
      price: 55,
      image: '/imagenes/PACK1.png',
      items: [
        { name: 'Snorkel', qty: 2 },
        { name: 'Mochila hielo Medium', qty: 1 },
        { name: 'Sombrilla', qty: 1 },
      ],
    },
    {
      id: 'atardecer',
      name: 'Pack Atardecer',
      price: 60,
      image: '/imagenes/PACK2.png',
      items: [
        { name: 'Sombrilla', qty: 1 },
        { name: 'Mochila hielo L', qty: 1 },
        { name: 'Snorkel', qty: 2 },
      ],
    },
    {
      id: 'aventura',
      name: 'Pack Aventura',
      price: 65,
      image: '/imagenes/PACK1.png',
      items: [
        { name: 'Paddle surf 2pax', qty: 1 },
        { name: 'Snorkel', qty: 2 },
        { name: 'Mochila hielo L', qty: 1 },
      ],
    },
    {
      id: 'premium',
      name: 'Pack Premium',
      price: 70,
      image: '/imagenes/PACK2.png',
      items: [
        { name: 'Sombrilla', qty: 1 },
        { name: 'Paddle surf 1pax', qty: 1 },
        { name: 'Snorkel', qty: 2 },
        { name: 'Mochila hielo L', qty: 1 },
      ],
    },
  ]), [])

  const selectedPack = packs.find((p) => p.id === selectedPackId) || null

  const [modalOpen, setModalOpen] = useState(false)

  const handleSelectPack = (id) => {
    setSelectedPackId(id)
    setModalOpen(true)
  }

  return (
    <main className="container">
      <header className="nav">
        <div className="brand-mark">
          <img src="/imagenes/Logo.Gopack.png" alt="GoPack" className="brand-logo" />
        </div>
        <nav className="nav-links">
          <a href="#benefits">Beneficios</a>
          <a href="#how">Como funciona</a>
          <a href="#packs">Packs</a>
          <a href="#reviews">Resenas</a>
        </nav>
        <div className="nav-actions">
          <span className="nav-chip">Mallorca 2026</span>
          <a className="btn primary" href="#packs">Reservar</a>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="kicker">GoPack Rentals</div>
          <h1>Alquila el pack. Vive la experiencia.</h1>
          <p>
            No compres. No acumules. Reserva el pack perfecto y nosotros nos
            encargamos del resto. Equipos premium, look moderno y cero
            complicaciones.
          </p>
          <div className="hero-actions">
            <a className="btn primary" href="#packs">Reservar ahora</a>
            <button className="btn outline" type="button" onClick={() => handleSelectPack(packs[0].id)}>
              Quiero el top pack
            </button>
          </div>
        </div>
        <div className="hero-panel">
          <div className="hero-visual">
            <img src="/imagenes/Flyer.png" alt="GoPack experience" />
            <div className="hero-chip">Top experience</div>
          </div>
          <div className="hero-stats">
            <div className="stat">
              <div className="stat-value">Alta gama</div>
              <div className="stat-label">Equipos curados</div>
            </div>
            <div className="stat">
              <div className="stat-value">Reserva simple</div>
              <div className="stat-label">En minutos</div>
            </div>
          </div>
        </div>
      </section>

      <div className="marquee">
        <div className="marquee-track">
          <span>GoPack</span>
          <span>Premium</span>
          <span>Beach Club</span>
          <span>Mallorca</span>
          <span>Experience</span>
          <span>GoPack</span>
          <span>Premium</span>
          <span>Beach Club</span>
          <span>Mallorca</span>
          <span>Experience</span>
        </div>
      </div>

      <section className="section section-slab" id="benefits">
        <div className="section-head">
          <div className="kicker">Problema + solucion</div>
          <h2>Deja de invertir en productos que se usan dos veces.</h2>
          <p className="muted">
            Compra, mantenimiento, espacio, desgaste. Todo eso se elimina con
            GoPack. Reserva, disfruta, devuelve. Simple.
          </p>
        </div>
        <div className="feature-grid">
          <div className="feature-card">
            <div className="feature-icon">
              <svg viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
                <path d="M8 12l2.5 2.5L16 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
            <div className="feature-title">Alta gama real</div>
            <div className="muted">Equipos premium listos para usar sin esfuerzo.</div>
          </div>
          <div className="feature-card">
            <div className="feature-icon">
              <svg viewBox="0 0 24 24" fill="none">
                <rect x="4" y="6" width="16" height="12" rx="3" stroke="currentColor" strokeWidth="1.5" />
                <path d="M8 12h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
            <div className="feature-title">Entrega simple</div>
            <div className="muted">Domicilio, pickup o van. Tu eliges.</div>
          </div>
          <div className="feature-card">
            <div className="feature-icon">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M6 16c2.5 2 9.5 2 12 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                <path d="M7 9h.01M17 9h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </div>
            <div className="feature-title">Experiencia GO</div>
            <div className="muted">Atencion humana y personalizada.</div>
          </div>
        </div>
      </section>

      <section className="section section-slab how" id="how">
        <div className="section-head">
          <div className="kicker">How it works</div>
          <h2>Reserva en tres pasos.</h2>
        </div>
        <div className="how-grid">
          <div className="how-step">
            <div className="step-index">01</div>
            <div>
              <h3>Elige tu pack</h3>
              <p className="muted">Selecciona el pack que mejor se adapta a tu plan.</p>
            </div>
          </div>
          <div className="how-step reverse">
            <div className="step-index">02</div>
            <div>
              <h3>Personaliza</h3>
              <p className="muted">Agrega items extra y elige la forma de entrega.</p>
            </div>
          </div>
          <div className="how-step">
            <div className="step-index">03</div>
            <div>
              <h3>Disfruta</h3>
              <p className="muted">Recibe el pack, vive la experiencia y devuelve.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-slab" id="packs">
        <div className="kicker">Portafolio</div>
        <h2>Packs prearmados</h2>
        <div className="packs-grid" style={{ marginTop: 16 }}>
          {packs.map((pack) => (
            <div className="pack-card" key={pack.id}>
              <div className="pack-image">
                <img src={pack.image} alt={pack.name} />
              </div>
              <div className="pack-price">Desde {pack.price} EUR</div>
              <div className="pack-title">{pack.name}</div>
              <div className="pack-items">
                {pack.items.map((p) => (
                  <span className="chip" key={`${pack.id}-${p.name}`}>
                    {p.qty}x {p.name}
                  </span>
                ))}
              </div>
              <button className="btn primary" type="button" onClick={() => handleSelectPack(pack.id)}>
                LO QUIERO
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="section section-slab" id="reviews">
        <div className="section-head">
          <div className="kicker">Social proof</div>
          <h2>Lo recomiendan viajeros y partners.</h2>
        </div>
        <div className="logo-strip">
          <span>SeaClub</span>
          <span>Nomad Ride</span>
          <span>Calas Studio</span>
          <span>Go Ventures</span>
        </div>
        <div className="testimonial-grid">
          <div className="testimonial-card">
            <div className="rating">*****</div>
            <p>"El pack llego impecable. Literal alquilar, disfrutar y ya."</p>
            <div className="muted">Lucia M. - Barcelona</div>
          </div>
          <div className="testimonial-card">
            <div className="rating">*****</div>
            <p>"Atencion rapida, calidad premium. Muy por encima de lo esperado."</p>
            <div className="muted">Augusto R. - Mallorca</div>
          </div>
        </div>
      </section>

      <section className="section cta-band">
        <div>
          <div className="kicker">Listo para reservar</div>
          <h2>El pack perfecto para tu dia.</h2>
          <p className="muted">Selecciona un pack y reserva en menos de un minuto.</p>
        </div>
        <a className="btn primary" href="#packs">Reservar</a>
      </section>

      <footer className="footer">
        <div>
          <img src="/imagenes/Logo.Gopack.png" alt="GoPack" className="brand-logo" />
          <p className="muted">Premium beach rentals - Mallorca.</p>
        </div>
        <div className="footer-links">
          <div>
            <div className="kicker">Company</div>
            <a href="#benefits">Beneficios</a>
            <a href="#packs">Packs</a>
            <a href="#reviews">Resenas</a>
          </div>
          <div>
            <div className="kicker">Soporte</div>
            <a href="#packs">Reservar</a>
            <a href="#how">Como funciona</a>
          </div>
          <div>
            <div className="kicker">Social</div>
            <a href="#">Instagram</a>
            <a href="#">TikTok</a>
          </div>
        </div>
      </footer>

      <section className="section" ref={formRef}>
        <SalesReservationForm
          selectedPack={selectedPack}
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          onSuccess={(res) => {
            setModalOpen(false)
            setSuccessOpen(true)
          }}
        />
      </section>

      {successOpen && (
        <div className="modal-overlay" role="alertdialog" aria-modal="true">
          <div className="modal-card" style={{ maxWidth: 520 }}>
            <div className="modal-header">
              <div>
                <div className="kicker">Gracias!</div>
                <div style={{ fontWeight: 700 }}>Muchas gracias por tu compra :)</div>
              </div>
            </div>
            <div className="muted" style={{ marginBottom: 16 }}>
              Tu reserva fue enviada. Te confirmaremos en breve.
            </div>
            <button
              className="btn primary"
              type="button"
              onClick={() => setSuccessOpen(false)}
            >
              Aceptar
            </button>
          </div>
        </div>
      )}
    </main>
  )
}
