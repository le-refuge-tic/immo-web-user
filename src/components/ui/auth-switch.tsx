import { cn } from '../../lib/utils'
import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import { authApi } from '../../api/authApi'
import { withColdStartRetry, isColdStartError } from '../../utils/coldStartRetry'
import { motion, AnimatePresence, useReducedMotion, type Transition } from 'framer-motion'
import type { LoginPayload } from '../../types/session'
import { estOtpRequise, type RegisterBody } from '../../types/auth'
import { Eye, EyeOff, Search, Home, Check, ShieldCheck, AlertTriangle, Loader2, Lock, ChevronDown, Mail } from 'lucide-react'
import { ImageSlider } from './image-slider'
import { CountryFlag } from './auth/CountryFlag'
import logoUrl from '../../assets/REFUGE-LOGO.webp'
import slide1 from '../../assets/onboarding-1.webp'
import slide2 from '../../assets/onboarding-2.webp'
import slide3 from '../../assets/onboarding-3.webp'
import slide4 from '../../assets/hero-interior.webp'
import '../../pages/auth/authNew.css'
import { toInternationalPhone, PHONE_PLACEHOLDER } from '../../utils/phone'
import { track } from '../../lib/analytics'
import { nameError, NAME_MAX_LENGTH } from '../../utils/nameRules'
import { valider } from '../../shared/saisie/validation'
import { schemaConnexion, schemaInscription } from '../../validation/schemas'
import { applyOtpInput } from '../../utils/otpInput'
import { apiMessage } from '../../utils/apiMessage'
import { POST_LOGIN_REDIRECT_KEY, isSessionExpired, clearSessionExpired, estDestinationInterne, isCompteInactif, clearCompteInactif } from '../../utils/sessionExpiry'
import { suppressionEnCours, suppressionProgrammee, type InfosSuppression } from '../../utils/suppressionCompte'
import { useConfirm } from '../../shared/dialogues/useConfirm'
import { useToast } from '../../context/useToast'
import { INSCRIPTION_PROPRIETAIRES_UNIQUEMENT as PROPRIO_SEUL } from '../../config/inscription'
import { PhoneInput as ChampTelephone } from '../../shared/saisie/champs'

/** Délai minimal entre l'affichage du formulaire et l'envoi (anti-robot). */
const MIN_FORM_MS = 3000

const COUNTRY_CODES = [
  { code: '+229', label: 'Bénin' },
  { code: '+228', label: 'Togo' },
  { code: '+225', label: "Côte d'Ivoire" },
  { code: '+221', label: 'Sénégal' },
  { code: '+33',  label: 'France' },
]

const OTP_LENGTH = 6
const RESEND_COOLDOWN = 60
const MSG_CODE_EXPIRE = 'Le code a expiré. Reconnectez-vous pour recevoir un nouveau code.'

function messageSuppressionProgrammee({ date, message }: InfosSuppression): string {
  const question = "Voulez-vous l'annuler et retrouver votre compte ?"
  if (date) return `La suppression de votre compte est prévue le ${date}. ${question}`
  return `${message ?? 'La suppression de votre compte est programmée.'} ${question}`
}

type RoleOption = { key: string; label: string; desc: string; icon: React.ReactNode }
const ROLES: RoleOption[] = [
  { key: 'prospect',     label: 'Je cherche un bien',   desc: 'À louer ou à acheter',              icon: <Search size={20} /> },
  { key: 'proprietaire', label: 'Je suis propriétaire', desc: 'Je mets mon bien en location/vente', icon: <Home size={20} /> },
]

// Slide de marque : fond seul. Logo, nom et accroche sont déjà dans le panneau fixe (SidePanel) ;
// les répéter ici les faisait se chevaucher.
function BrandSlide() {
  return (
    <div
      className="w-full h-full"
      style={{
        // couleur-libre : dégradé d'illustration du panneau de connexion, identique dans les deux thèmes
        background: 'linear-gradient(160deg, #0A0E1A 0%, #14192B 45%, #1E1533 100%)',
      }}
    />
  )
}

const SLIDES = [<BrandSlide key="brand" />, slide1, slide2, slide3, slide4]

const PITCH_ITEMS = [
  'Maisons, appartements et terrains à louer ou à acheter',
  'Réservez des visites en quelques clics',
  'Échangez directement avec les propriétaires',
]

const stepVariants = {
  enter: (dir: number) => ({ x: dir * 24, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir * -24, opacity: 0 }),
}

// ── Panneau gauche : ImageSlider + overlay REFUGE ──────────────────────────
export function SidePanel() {
  return (
    <div className="auth-side hidden lg:flex">
      <ImageSlider slides={SLIDES} interval={4000} className="absolute inset-0" />

      {/* Overlay gradient pour lisibilité */}
      <div className="absolute inset-0 bg-gradient-to-t from-text-dark/80 via-text-dark/20 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-r from-brand/30 to-transparent" />


      {/* Contenu sur l'overlay */}
      <div className="relative z-10 flex flex-col h-full p-8 justify-between">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <img src={logoUrl} alt="REFUGE" className="logo-refuge w-20 h-20 object-contain drop-shadow-lg" />
          <span className="text-white text-xl font-black tracking-tight drop-shadow">REFUGE</span>
        </div>

        {/* Tagline + pitch en bas */}
        <div>
          <p className="text-white text-3xl font-black leading-tight tracking-tight drop-shadow-lg mb-5">
            Trouvez votre<br />
            <span className="text-secondary">logement idéal</span><br />
            au Bénin
          </p>
          <div className="flex flex-col gap-2">
            {PITCH_ITEMS.map(text => (
              <div key={text} className="flex items-center gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-brand shrink-0" />
                <span className="text-white/90 text-sm font-medium drop-shadow">{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Sous-composants UI partagés (inline dans ce fichier standalone) ─────────
export function ErrorBanner({ message, id }: { message: string; id?: string }) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          id={id}
          key={message}
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          role="alert"
          aria-live="assertive"
          className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-800 mb-3"
        >
          <AlertTriangle size={15} className="mt-px shrink-0" />
          <span>{message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function PrimaryButton({
  loading, disabled, loadingLabel, children, onClick, type = 'submit', className = '',
}: {
  loading?: boolean; disabled?: boolean; loadingLabel?: string
  children: React.ReactNode; onClick?: () => void; type?: 'submit' | 'button'; className?: string
}) {
  return (
    <motion.button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      whileTap={{ scale: 0.985 }}
      className={cn(
        'relative flex w-full items-center justify-center gap-2 rounded-xl h-10 text-[14px] font-bold bg-primary text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2',
        className,
      )}
    >
      {loading ? <><Loader2 size={16} className="animate-spin" />{loadingLabel ?? children}</> : children}
    </motion.button>
  )
}

// ── Champ téléphone unifié (drapeau + indicatif | numéro) ────────────────────
export function PhoneInput({
  id, countryCode, phone, onCountryChange, onPhoneChange, autoComplete = 'tel', 'aria-invalid': ariaInvalid,
}: {
  id?: string; countryCode: string; phone: string
  onCountryChange: (v: string) => void; onPhoneChange: (v: string) => void
  autoComplete?: string; 'aria-invalid'?: boolean
}) {
  const current = COUNTRY_CODES.find(c => c.code === countryCode) ?? COUNTRY_CODES[0]
  return (
    <div className="auth-phone">
      <div className="auth-phone-country">
        <CountryFlag code={current.code} />
        <span className="auth-phone-code">{current.code}</span>
        <ChevronDown size={14} className="auth-phone-caret" />
        <select
          className="auth-phone-select"
          value={countryCode}
          onChange={e => onCountryChange(e.target.value)}
          aria-label="Indicatif pays"
        >
          {COUNTRY_CODES.map(c => (
            <option key={c.code} value={c.code}>{c.label} ({c.code})</option>
          ))}
        </select>
      </div>
      <span className="auth-phone-divider" />
      <ChampTelephone
        id={id}
        etranger={countryCode !== '+229'}
        className="auth-phone-number"
        value={phone}
        onChange={e => onPhoneChange(e.target.value)}
        placeholder={PHONE_PLACEHOLDER}
        autoComplete={autoComplete}
        aria-invalid={ariaInvalid}
      />
    </div>
  )
}

// ── Formulaire de connexion ─────────────────────────────────────────────────
function LoginForm({ onSwitch }: { onSwitch: () => void }) {
  const { login } = useAuth()
  const navigate = useNavigate()
  const prefersReduced = useReducedMotion()
  const [countryCode, setCountryCode] = useState('+229')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [formStep, setFormStep] = useState<'credentials' | 'otp'>('credentials')
  const [stepDir, setStepDir] = useState(1)
  const [sessionToken, setSessionToken] = useState('')
  const [otpDigits, setOtpDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''))
  const [otpError, setOtpError] = useState('')
  const [otpLoading, setOtpLoading] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)
  const otpRefs = useRef<(HTMLInputElement | null)[]>([])
  const { choisir } = useConfirm()
  const toast = useToast()
  // Compte en suppression : téléphone et code gardés en mémoire le temps de proposer l'annulation (jamais stockés).
  const annulationRef = useRef<{ telephone: string; code: string } | null>(null)
  // FE-B-002 : arrivée ici après expiration de la session (voir httpInterceptor)
  const [sessionExpired] = useState(() => isSessionExpired())
  // Session fermée par le serveur : compte en suppression ou supprimé (voir httpInterceptor)
  const [compteInactif] = useState(() => isCompteInactif())
  useEffect(() => { clearSessionExpired(); clearCompteInactif() }, [])

  useEffect(() => {
    if (resendCooldown <= 0) return
    const t = setTimeout(() => setResendCooldown(s => s - 1), 1000)
    return () => clearTimeout(t)
  }, [resendCooldown])

  const completeLogin = (data: LoginPayload) => {
    login(data)
    const redirect = sessionStorage.getItem(POST_LOGIN_REDIRECT_KEY)
    if (redirect) {
      sessionStorage.removeItem(POST_LOGIN_REDIRECT_KEY)
      if (estDestinationInterne(redirect)) { navigate(redirect, { replace: true }); return }
    }
    const role = data.user?.role
    if (role === 'proprietaire') navigate('/proprietaire', { replace: true })
    else navigate('/', { replace: true })
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    const verif = valider(schemaConnexion(countryCode), { telephone: phone, password })
    if (!verif.ok) { setError(Object.values(verif.erreurs)[0]); return }
    setLoading(true); setError('')
    try {
      const fullPhone = toInternationalPhone(countryCode, phone)
      const data = await withColdStartRetry(
        () => authApi.loginPhone(fullPhone, password),
        () => setError('Le serveur se réveille, nouvelle tentative…'),
      )
      setError('')
      if (estOtpRequise(data)) {
        setSessionToken(data.session_token)
        setOtpDigits(Array(OTP_LENGTH).fill('')); setOtpError('')
        setStepDir(1); setFormStep('otp')
        setResendCooldown(RESEND_COOLDOWN); setTimeout(() => otpRefs.current[0]?.focus(), 50)
      } else { completeLogin(data) }
    } catch (err: unknown) {
      setError((isColdStartError(err) ? 'Le serveur met du temps à répondre. Réessayez dans quelques secondes.' : apiMessage(err) || 'Identifiants incorrects'))
    }
    setLoading(false)
  }

  const resendOtp = async () => {
    if (resendCooldown > 0) return
    setLoading(true); setOtpError('')
    try {
      const fullPhone = toInternationalPhone(countryCode, phone)
      const data = await withColdStartRetry(() => authApi.loginPhone(fullPhone, password), () => setOtpError('Le serveur se réveille…'))
      setOtpError('')
      if (estOtpRequise(data)) { setSessionToken(data.session_token); setOtpDigits(Array(OTP_LENGTH).fill('')); setResendCooldown(RESEND_COOLDOWN) }
    } catch (err: unknown) {
      setOtpError((isColdStartError(err) ? 'Le serveur met du temps à répondre. Réessayez.' : apiMessage(err) || "Impossible de renvoyer le code"))
    }
    setLoading(false)
  }

  const verifyOtp = async (code: string, tokenOverride?: string) => {
    if (code.length < OTP_LENGTH) return
    setOtpLoading(true); setOtpError('')
    try {
      const data = await withColdStartRetry(() => authApi.verifyOtp(tokenOverride ?? sessionToken, code))
      completeLogin(data)
    } catch (err: unknown) {
      const suppression = suppressionProgrammee(err)
      if (suppression) {
        setOtpLoading(false)
        await proposerAnnulationSuppression(code, suppression)
        return
      }
      setOtpError((isColdStartError(err) ? 'Le serveur met du temps à répondre. Réessayez.' : apiMessage(err) || 'Code incorrect'))
      setOtpDigits(Array(OTP_LENGTH).fill(''))
      setTimeout(() => otpRefs.current[0]?.focus(), 50)
    }
    setOtpLoading(false)
  }

  /** Retour à la saisie du numéro ; `effacerNumero` vide aussi téléphone et mot de passe (réponse « Non »). */
  const retourConnexion = (message: string, effacerNumero: boolean) => {
    annulationRef.current = null
    setSessionToken(''); setOtpDigits(Array(OTP_LENGTH).fill('')); setOtpError('')
    if (effacerNumero) { setPhone(''); setPassword('') }
    setStepDir(-1); setFormStep('credentials'); setError(message)
  }

  // 403 SUPPRESSION_PROGRAMMEE : le code est bon mais le compte est en suppression ; on propose de l'annuler.
  const proposerAnnulationSuppression = async (code: string, infos: InfosSuppression) => {
    annulationRef.current = { telephone: toInternationalPhone(countryCode, phone), code }
    const choix = await choisir({
      titre: 'Suppression programmée',
      message: messageSuppressionProgrammee(infos),
      actions: [
        { valeur: 'annuler', libelle: 'Annuler la suppression', ton: 'primaire' },
        { valeur: 'non', libelle: 'Non', ton: 'neutre' },
      ],
    })
    const demande = annulationRef.current
    if (choix !== 'annuler' || !demande) { retourConnexion('', true); return }
    setOtpLoading(true)
    try {
      const data = await withColdStartRetry(() => authApi.annulerSuppression(demande.telephone, demande.code))
      annulationRef.current = null
      completeLogin(data)
      toast('Votre compte a été réactivé.', 'success')
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } }).response?.status
      if (status === 401) retourConnexion(MSG_CODE_EXPIRE, false)
      else {
        // Le code reste valable 5 min : le ressaisir rouvre la boîte de dialogue.
        annulationRef.current = null
        setOtpDigits(Array(OTP_LENGTH).fill(''))
        setOtpError(isColdStartError(err) ? 'Le serveur met du temps à répondre. Réessayez.' : apiMessage(err) || "La suppression n'a pas pu être annulée. Réessayez.")
      }
    }
    setOtpLoading(false)
  }

  // Saisie, collage ou remplissage automatique (SMS) : répartit les chiffres à partir de la case courante
  const applyOtpChars = (index: number, raw: string) => {
    const r = applyOtpInput(otpDigits, index, raw, OTP_LENGTH)
    setOtpDigits(r.digits)
    otpRefs.current[r.focusIndex]?.focus()
    if (r.code) verifyOtp(r.code)
  }
  const handleOtpChange = (index: number, value: string) => applyOtpChars(index, value)
  const handleOtpPaste = (index: number, e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault(); applyOtpChars(index, e.clipboardData.getData('text'))
  }

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) otpRefs.current[index - 1]?.focus()
  }

  const maskedPhone = phone.length >= 4 ? `••••${phone.slice(-4)}` : phone
  const transition: Transition = { duration: prefersReduced ? 0 : 0.2, ease: [0.4, 0, 0.2, 1] }

  return (
    <AnimatePresence mode="wait" custom={stepDir}>
      {formStep === 'credentials' ? (
        <motion.div key="creds" custom={stepDir} variants={stepVariants} initial="enter" animate="center" exit="exit" transition={transition}>
          {compteInactif ? (
            <>
              <h1 className="auth-title">Compte inactif</h1>
              <p className="auth-sub" role="status">Votre compte n'est plus actif.</p>
            </>
          ) : sessionExpired ? (
            <>
              <h1 className="auth-title">Session expirée</h1>
              <p className="auth-sub" role="status">Reconnectez-vous pour reprendre là où vous en étiez.</p>
            </>
          ) : (
            <>
              <h1 className="auth-title">Bienvenue</h1>
              <p className="auth-sub">Connectez-vous pour accéder à votre espace</p>
            </>
          )}
          <ErrorBanner message={error} id="login-error" />
          <form onSubmit={handleLogin} className="flex flex-col gap-2" aria-describedby={error ? 'login-error' : undefined}>
            <div className="auth-field">
              <label htmlFor="login-phone" className="auth-label">Numéro de téléphone</label>
              <PhoneInput id="login-phone" countryCode={countryCode} phone={phone} onCountryChange={setCountryCode} onPhoneChange={setPhone} aria-invalid={!!error} />
            </div>
            <div className="auth-field">
              <label htmlFor="login-password" className="auth-label">Mot de passe</label>
              <div className="relative">
                <Lock size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
                <input id="login-password" type={showPwd ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" autoComplete="current-password" className="auth-input pad-icon-left pad-icon-right w-full" />
                <button type="button" onClick={() => setShowPwd(v => !v)} aria-pressed={showPwd} aria-label={showPwd ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} className="absolute right-3 -mr-1.5 p-1.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-text-dark transition-colors rounded-md focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2">
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <button type="button" onClick={() => navigate('/mot-de-passe-oublie')} className="mt-1.5 text-right text-[13px] font-semibold text-brand hover:underline" style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', display: 'block', width: '100%' }}>
                Mot de passe oublié ?
              </button>
            </div>
            <PrimaryButton loading={loading} loadingLabel="Connexion…" className="mt-1">Se connecter</PrimaryButton>
          </form>
          <div className="auth-divider" />
          <p className="auth-footer">
            {PROPRIO_SEUL ? 'Vous êtes propriétaire ?' : 'Nouveau ici ?'}{' '}
            <button type="button" onClick={onSwitch} className="auth-link">{PROPRIO_SEUL ? 'Créez votre compte' : 'Créer un compte'}</button>
          </p>
          <button type="button" onClick={() => navigate(-1)} className="mt-3 block w-full min-h-[44px] text-center text-sm font-semibold text-ink-muted hover:text-text-dark transition-colors" style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>
            Retour à l'accueil
          </button>
        </motion.div>
      ) : (
        <motion.div key="otp" custom={stepDir} variants={stepVariants} initial="enter" animate="center" exit="exit" transition={transition}>
          <div className="flex flex-col items-center text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[rgba(75,107,255,0.12)]">
              <ShieldCheck size={22} className="text-brand" />
            </div>
            <h1 className="auth-title">Vérification</h1>
            <p className="auth-sub">Code envoyé au numéro se terminant par <strong className="text-text-dark">{maskedPhone}</strong></p>
          </div>
          <ErrorBanner message={otpError} />
          <div className="flex gap-2 mb-5 justify-center">
            {otpDigits.map((d, i) => (
              <motion.input key={i} ref={el => { otpRefs.current[i] = el }} value={d}
                onChange={e => handleOtpChange(i, e.target.value)} onKeyDown={e => handleOtpKeyDown(i, e)} onPaste={e => handleOtpPaste(i, e)}
                inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'} maxLength={i === 0 ? OTP_LENGTH : 1} disabled={otpLoading}
                // couleur-libre : framer-motion interpole entre deux couleurs réelles, pas entre des variables CSS
                animate={{ borderColor: d ? '#4160F2' : otpError ? '#FF3B30' : 'rgba(0,0,0,0.12)', backgroundColor: d ? 'rgba(75,107,255,0.06)' : '#F5F5F7' }}
                transition={{ duration: 0.15 }}
                className="h-11 w-9 rounded-xl border-[1.5px] text-center text-lg font-bold text-text-dark outline-none disabled:opacity-50 focus:border-brand focus:shadow-[0_0_0_3px_rgba(75,107,255,0.15)] focus:bg-white"
                aria-label={`Chiffre ${i + 1}`}
              />
            ))}
          </div>
          <PrimaryButton type="button" onClick={() => verifyOtp(otpDigits.join(''))} loading={otpLoading} disabled={otpDigits.some(d => !d)} loadingLabel="Vérification…">Confirmer</PrimaryButton>
          <div className="mt-3 text-sm text-ink-muted text-center">
            {resendCooldown > 0 ? <span className="inline-flex min-h-[44px] items-center gap-1">Renvoyer dans <strong className="text-text-dark">{resendCooldown}s</strong></span> : (
              <button type="button" onClick={resendOtp} disabled={loading} className="min-h-[44px] px-2 font-semibold text-brand hover:underline disabled:opacity-60">
                {loading ? 'Envoi…' : 'Renvoyer le code'}
              </button>
            )}
          </div>
          <button type="button" onClick={() => { setStepDir(-1); setFormStep('credentials'); setError('') }} className="mt-3 block w-full min-h-[44px] text-center text-sm font-semibold text-ink-muted hover:text-text-dark transition-colors" style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>
            Retour
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// ── Formulaire d'inscription ────────────────────────────────────────────────
function RegisterForm({ onSwitch }: { onSwitch: () => void }) {
  const { login } = useAuth()
  const navigate = useNavigate()
  const prefersReduced = useReducedMotion()
  const [step, setStep] = useState(PROPRIO_SEUL ? 2 : 1)
  const [stepDir, setStepDir] = useState(1)
  const [role, setRole] = useState(() => {
    // Inscription web propriétaire uniquement : le rôle est fixé, ni suggestion ni paramètre d'URL.
    if (PROPRIO_SEUL) return 'proprietaire'
    const suggere = localStorage.getItem('rg_role_suggere')
    return suggere === 'proprietaire' || suggere === 'prospect' ? suggere : ''
  })
  const [nom, setNom] = useState('')
  const [prenom, setPrenom] = useState('')
  const [nomTouched, setNomTouched] = useState(false)
  const [prenomTouched, setPrenomTouched] = useState(false)
  // L'erreur n'apparaît qu'une fois le champ quitté, puis se corrige au fil de la saisie.
  const nomError = nomTouched ? nameError('Nom', nom) : null
  const prenomError = prenomTouched ? nameError('Prénom', prenom) : null
  const [countryCode, setCountryCode] = useState('+229')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPwd, setConfirmPwd] = useState('')
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  // Anti-spam : champ piège invisible + délai minimal avant envoi (un humain met plus de 3 s).
  const [siteWeb, setSiteWeb] = useState('')
  const formShownAtRef = useRef(Date.now())
  const [showPwd, setShowPwd] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sessionToken, setSessionToken] = useState('')
  const [otpDigits, setOtpDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''))
  const [otpError, setOtpError] = useState('')
  const [otpLoading, setOtpLoading] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)
  const [resending, setResending] = useState(false)
  const otpRefs = useRef<(HTMLInputElement | null)[]>([])
  const { choisir } = useConfirm()
  const telephone = toInternationalPhone(countryCode, phone)

  useEffect(() => {
    if (resendCooldown <= 0) return
    const t = setTimeout(() => setResendCooldown(s => s - 1), 1000)
    return () => clearTimeout(t)
  }, [resendCooldown])

  const completeLogin = (data: LoginPayload) => {
    login(data)
    // Même retour à la page d'origine que LoginForm ; destination interne uniquement (jamais de redirection externe).
    const redirect = sessionStorage.getItem(POST_LOGIN_REDIRECT_KEY)
    if (redirect) {
      sessionStorage.removeItem(POST_LOGIN_REDIRECT_KEY)
      if (estDestinationInterne(redirect)) { navigate(redirect, { replace: true }); return }
    }
    const userRole = data.user?.role
    if (userRole === 'proprietaire') navigate('/proprietaire', { replace: true })
    else navigate('/', { replace: true })
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setNomTouched(true); setPrenomTouched(true)
    // Lot 15 : règles du schéma d'inscription (mêmes que RegisterDto), première erreur affichée.
    const verif = valider(schemaInscription(countryCode), { nom, prenom, telephone: phone, email, password, confirmation: confirmPwd, conditions: acceptedTerms })
    if (!verif.ok) { setError(Object.values(verif.erreurs)[0]); return }
    if (Date.now() - formShownAtRef.current < MIN_FORM_MS) { setError('Vérifiez vos informations puis validez à nouveau.'); return }
    setLoading(true); setError('')
    try {
      const body: RegisterBody = { role, nom: nom.trim(), prenom: prenom.trim(), password, site_web: siteWeb }
      if (phone.trim()) body.telephone = telephone
      if (email.trim()) body.email = email.trim()
      const registerData = await authApi.register(body)
      track('inscription')
      if (registerData?.access_token || registerData?.token) {
        completeLogin(registerData); return
      }
      const loginFn = phone.trim()
        ? () => authApi.loginPhone(telephone, password)
        : () => authApi.loginEmail(email.trim(), password)
      const data = await withColdStartRetry(loginFn, () => setError('Le serveur se réveille, nouvelle tentative…'))
      setError('')
      if (estOtpRequise(data)) {
        setSessionToken(data.session_token)
        setOtpDigits(Array(OTP_LENGTH).fill('')); setOtpError('')
        setStepDir(1); setStep(3)
        setResendCooldown(RESEND_COOLDOWN); setTimeout(() => otpRefs.current[0]?.focus(), 50)
      } else { completeLogin(data) }
    } catch (err: unknown) {
      const enCours = suppressionEnCours(err)
      if (enCours) {
        setLoading(false)
        await signalerSuppressionEnCours(enCours)
        return
      }
      setError((isColdStartError(err) ? 'Le serveur met du temps à répondre. Réessayez dans quelques secondes.' : apiMessage(err) || "Erreur lors de l'inscription"))
    }
    setLoading(false)
  }

  // 409 SUPPRESSION_EN_COURS : le numéro appartient à un compte en suppression, réactivable en se connectant.
  const signalerSuppressionEnCours = async ({ message }: InfosSuppression) => {
    const choix = await choisir({
      titre: 'Compte en cours de suppression',
      message: message ?? 'Ce numéro appartient à un compte en cours de suppression.',
      actions: [
        { valeur: 'connexion', libelle: 'Se connecter', ton: 'primaire' },
        { valeur: 'fermer', libelle: 'Fermer', ton: 'neutre' },
      ],
    })
    if (choix === 'connexion') onSwitch()
  }

  const resendOtp = async () => {
    if (resendCooldown > 0) return
    setResending(true); setOtpError('')
    try {
      const resendFn = phone.trim()
        ? () => authApi.loginPhone(telephone, password)
        : () => authApi.loginEmail(email.trim(), password)
      const data = await withColdStartRetry(resendFn, () => setOtpError('Le serveur se réveille…'))
      setOtpError('')
      if (estOtpRequise(data)) { setSessionToken(data.session_token); setOtpDigits(Array(OTP_LENGTH).fill('')); setResendCooldown(RESEND_COOLDOWN) }
    } catch (err: unknown) {
      setOtpError((isColdStartError(err) ? 'Le serveur met du temps à répondre. Réessayez.' : apiMessage(err) || "Impossible de renvoyer le code"))
    }
    setResending(false)
  }

  const verifyOtp = async (code: string, tokenOverride?: string) => {
    if (code.length < OTP_LENGTH) return
    setOtpLoading(true); setOtpError('')
    try {
      const data = await withColdStartRetry(() => authApi.verifyOtp(tokenOverride ?? sessionToken, code))
      completeLogin(data)
    } catch (err: unknown) {
      setOtpError((isColdStartError(err) ? 'Le serveur met du temps à répondre. Réessayez.' : apiMessage(err) || 'Code incorrect'))
      setOtpDigits(Array(OTP_LENGTH).fill(''))
      setTimeout(() => otpRefs.current[0]?.focus(), 50)
    }
    setOtpLoading(false)
  }

  // Saisie, collage ou remplissage automatique (SMS) : répartit les chiffres à partir de la case courante
  const applyOtpChars = (index: number, raw: string) => {
    const r = applyOtpInput(otpDigits, index, raw, OTP_LENGTH)
    setOtpDigits(r.digits)
    otpRefs.current[r.focusIndex]?.focus()
    if (r.code) verifyOtp(r.code)
  }
  const handleOtpChange = (index: number, value: string) => applyOtpChars(index, value)
  const handleOtpPaste = (index: number, e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault(); applyOtpChars(index, e.clipboardData.getData('text'))
  }

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) otpRefs.current[index - 1]?.focus()
  }

  const maskedPhone = phone.length >= 4 ? `••••${phone.slice(-4)}` : phone
  const goTo = (s: number) => { setStepDir(s > step ? 1 : -1); setStep(s) }
  const transition: Transition = { duration: prefersReduced ? 0 : 0.2, ease: [0.4, 0, 0.2, 1] }

  return (
    <>
      {step !== 3 && (
        <div className="auth-step-dots">
          {(PROPRIO_SEUL ? [2, 3] : [1, 2, 3]).map(s => (
            <div key={s} className={`auth-step-dot${s === step ? ' active' : s < step ? ' done' : ''}`} />
          ))}
        </div>
      )}

      <AnimatePresence mode="wait" custom={stepDir}>
        {step === 1 && (
          <motion.div key="r1" custom={stepDir} variants={stepVariants} initial="enter" animate="center" exit="exit" transition={transition}>
            <h1 className="auth-title">Qui êtes-vous ?</h1>
            <p className="auth-sub">Choisissez le profil qui vous correspond</p>
            <ErrorBanner message={error} />
            <div className="flex flex-col gap-2">
              {ROLES.map(r => (
                <button key={r.key} type="button" onClick={() => setRole(r.key)} className={`auth-role-card${role === r.key ? ' active' : ''}`}>
                  <div className="auth-role-icon">{r.icon}</div>
                  <div className="flex-1 text-left">
                    <p className="text-[15px] font-bold text-text-dark">{r.label}</p>
                    <p className="text-xs text-ink-muted mt-0.5">{r.desc}</p>
                  </div>
                  <div className="auth-role-check">{role === r.key && <Check size={11} strokeWidth={3} />}</div>
                </button>
              ))}
            </div>
            <PrimaryButton type="button" onClick={() => { if (!role) { setError('Choisissez un profil'); return } setError(''); goTo(2) }} className="mt-5">Continuer</PrimaryButton>
            <div className="auth-divider" />
            <p className="auth-footer">Déjà un compte ?{' '}<button type="button" onClick={onSwitch} className="auth-link">Se connecter</button></p>
            <button type="button" onClick={() => navigate(-1)} className="mt-3 block w-full min-h-[44px] text-center text-sm font-semibold text-ink-muted hover:text-text-dark transition-colors" style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>Retour à l'accueil</button>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div key="r2" custom={stepDir} variants={stepVariants} initial="enter" animate="center" exit="exit" transition={transition}>
            <h1 className="auth-title">{PROPRIO_SEUL ? 'Vous êtes propriétaire ?' : 'Vos informations'}</h1>
            <p className="auth-sub">{PROPRIO_SEUL ? 'Créez votre compte propriétaire' : 'Quelques infos pour créer votre compte'}</p>
            <ErrorBanner message={error} id="register-error" />
            <form onSubmit={handleRegister} className="flex flex-col gap-2" aria-describedby={error ? 'register-error' : undefined}>
              <div className="flex gap-2">
                <div className="auth-field flex-1">
                  <label htmlFor="reg-nom" className="auth-label">Nom</label>
                  <input id="reg-nom" value={nom} onChange={e => setNom(e.target.value)} onBlur={() => setNomTouched(true)} placeholder="Dupont" required maxLength={NAME_MAX_LENGTH}
                    aria-invalid={!!nomError} aria-describedby={nomError ? 'reg-nom-error' : undefined} className="auth-input" />
                  {nomError && <p id="reg-nom-error" className="mt-1 text-xs font-semibold text-red-700">{nomError}</p>}
                </div>
                <div className="auth-field flex-1">
                  <label htmlFor="reg-prenom" className="auth-label">Prénom</label>
                  <input id="reg-prenom" value={prenom} onChange={e => setPrenom(e.target.value)} onBlur={() => setPrenomTouched(true)} placeholder="Jean" required maxLength={NAME_MAX_LENGTH}
                    aria-invalid={!!prenomError} aria-describedby={prenomError ? 'reg-prenom-error' : undefined} className="auth-input" />
                  {prenomError && <p id="reg-prenom-error" className="mt-1 text-xs font-semibold text-red-700">{prenomError}</p>}
                </div>
              </div>
              <div className="auth-field">
                <label htmlFor="reg-phone" className="auth-label">Téléphone</label>
                <PhoneInput id="reg-phone" countryCode={countryCode} phone={phone} onCountryChange={setCountryCode} onPhoneChange={setPhone} />
              </div>
              <div className="auth-field">
                <label htmlFor="reg-email" className="auth-label">Email <span className="normal-case font-normal text-ink-muted">(optionnel)</span></label>
                <div className="relative">
                  <Mail size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
                  <input id="reg-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="email@exemple.com" className="auth-input pad-icon-left w-full" />
                </div>
              </div>
              <div className="auth-field">
                <label htmlFor="reg-password" className="auth-label">Mot de passe</label>
                <div className="relative">
                  <Lock size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
                  <input id="reg-password" type={showPwd ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Min. 8 caractères" required className="auth-input pad-icon-left pad-icon-right w-full" />
                  <button type="button" onClick={() => setShowPwd(v => !v)} aria-pressed={showPwd} aria-label={showPwd ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} className="absolute right-3 -mr-1.5 p-1.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-text-dark transition-colors rounded-md focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2">
                    {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <div className="auth-field">
                <label htmlFor="reg-confirm" className="auth-label">Confirmer</label>
                <div className="relative">
                  <Lock size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
                  <input id="reg-confirm" type={showConfirm ? 'text' : 'password'} value={confirmPwd} onChange={e => setConfirmPwd(e.target.value)} placeholder="Répéter le mot de passe" required className="auth-input pad-icon-left pad-icon-right w-full" />
                  <button type="button" onClick={() => setShowConfirm(v => !v)} aria-pressed={showConfirm} aria-label={showConfirm ? 'Masquer la confirmation du mot de passe' : 'Afficher la confirmation du mot de passe'} className="absolute right-3 -mr-1.5 p-1.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-text-dark transition-colors rounded-md focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2">
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              {/* Champ piège : hors écran, ignoré par les lecteurs d'écran et l'autoremplissage */}
              <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
                <label htmlFor="site_web">Site web</label>
                <input id="site_web" name="site_web" type="text" tabIndex={-1} autoComplete="off" value={siteWeb} onChange={e => setSiteWeb(e.target.value)} />
              </div>
              <label className="auth-terms">
                <input type="checkbox" className="sr-only" checked={acceptedTerms} onChange={e => setAcceptedTerms(e.target.checked)} />
                <span className="auth-terms-box">{acceptedTerms && <Check size={12} strokeWidth={3} />}</span>
                <span className="auth-terms-text">
                  J'accepte les{' '}
                  <a href="/cgu" target="_blank" rel="noreferrer" className="auth-link">conditions d'utilisation</a> et la{' '}
                  <a href="/confidentialite" target="_blank" rel="noreferrer" className="auth-link">politique de confidentialité</a> de REFUGE.
                </span>
              </label>
              <div className="flex gap-2 mt-1">
                {!PROPRIO_SEUL && <button type="button" onClick={() => { setError(''); goTo(1) }} className="h-12 rounded-xl border border-[rgba(0,0,0,0.30)] bg-transparent px-5 text-[15px] font-bold text-text-dark hover:bg-black/5 transition-colors shrink-0">Retour</button>}
                <PrimaryButton loading={loading} loadingLabel="Création…" className="flex-1">S'inscrire</PrimaryButton>
              </div>
            </form>
            <div className="auth-divider" />
            <p className="auth-footer">Déjà un compte ?{' '}<button type="button" onClick={onSwitch} className="auth-link">Se connecter</button></p>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div key="r3" custom={stepDir} variants={stepVariants} initial="enter" animate="center" exit="exit" transition={transition}>
            <div className="flex flex-col items-center text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[rgba(75,107,255,0.12)]">
                <ShieldCheck size={28} className="text-brand" />
              </div>
              <h1 className="auth-title">Vérification</h1>
              <p className="auth-sub">Code envoyé au numéro se terminant par <strong className="text-text-dark">{maskedPhone}</strong></p>
            </div>
            <ErrorBanner message={otpError} />
            <div className="flex gap-2 mb-5 justify-center">
              {otpDigits.map((d, i) => (
                <motion.input key={i} ref={el => { otpRefs.current[i] = el }} value={d}
                  onChange={e => handleOtpChange(i, e.target.value)} onKeyDown={e => handleOtpKeyDown(i, e)} onPaste={e => handleOtpPaste(i, e)}
                  inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'} maxLength={i === 0 ? OTP_LENGTH : 1} disabled={otpLoading}
                  // couleur-libre : framer-motion interpole entre deux couleurs réelles, pas entre des variables CSS
                  animate={{ borderColor: d ? '#4160F2' : otpError ? '#FF3B30' : 'rgba(0,0,0,0.12)', backgroundColor: d ? 'rgba(75,107,255,0.06)' : '#F5F5F7' }}
                  transition={{ duration: 0.15 }}
                  className="h-11 w-9 rounded-xl border-[1.5px] text-center text-lg font-bold text-text-dark outline-none disabled:opacity-50 focus:border-brand focus:shadow-[0_0_0_3px_rgba(75,107,255,0.15)] focus:bg-white"
                  aria-label={`Chiffre ${i + 1}`}
                />
              ))}
            </div>
            <PrimaryButton type="button" onClick={() => verifyOtp(otpDigits.join(''))} loading={otpLoading} disabled={otpDigits.some(d => !d)} loadingLabel="Vérification…">Confirmer</PrimaryButton>
            <div className="mt-3 text-sm text-ink-muted text-center">
              {resendCooldown > 0 ? <span className="inline-flex min-h-[44px] items-center gap-1">Renvoyer dans <strong className="text-text-dark">{resendCooldown}s</strong></span> : (
                <button type="button" onClick={resendOtp} disabled={resending} className="min-h-[44px] px-2 font-semibold text-brand hover:underline disabled:opacity-60">
                  {resending ? 'Envoi…' : 'Renvoyer le code'}
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

// ── Toggle switch Login / Register ──────────────────────────────────────────
function ModeToggle({ mode, onChange }: { mode: 'login' | 'register'; onChange: (m: 'login' | 'register') => void }) {
  return (
    <div className="flex items-center bg-[rgba(0,0,0,0.05)] rounded-xl p-0.5 mb-4">
      {(['login', 'register'] as const).map(m => (
        <button
          key={m}
          type="button"
          onClick={() => onChange(m)}
          className={cn(
            'flex-1 h-8 rounded-[10px] text-[13px] font-bold transition-all duration-200',
            mode === m
              ? 'bg-white text-brand dark:text-brand-soft shadow-sm'
              : 'text-ink-muted hover:text-text-dark'
          )}
        >
          {m === 'login' ? 'Connexion' : 'Inscription'}
        </button>
      ))}
    </div>
  )
}



// ── Composant principal exporté ─────────────────────────────────────────────
export function AuthSwitch({ defaultMode = 'login' }: { defaultMode?: 'login' | 'register' }) {
  const [mode, setMode] = useState<'login' | 'register'>(defaultMode)

  return (
    <div className="auth-root">
      <SidePanel />

      <div className="auth-panel">
        <div className="auth-form-inner">
          <div className="flex justify-center mb-3">
            <img src={logoUrl} alt="REFUGE" className="logo-refuge w-20 h-20 object-contain drop-shadow-md" />
          </div>

          <ModeToggle mode={mode} onChange={setMode} />

          {mode === 'login'
            ? <LoginForm onSwitch={() => setMode('register')} />
            : <RegisterForm onSwitch={() => setMode('login')} />
          }
        </div>
      </div>
    </div>
  )
}

