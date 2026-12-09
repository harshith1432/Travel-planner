import { useState, FormEvent, ReactNode, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Compass, Sparkles, ArrowRight, Loader2, ChevronDown, ChevronUp, CheckCircle2, XCircle, HelpCircle, MapPin, Calendar, Clock } from "lucide-react";
import Header from "../components/Header";
import { useToaster } from "../components/Toaster";

const INTERESTS = ["Nature", "Historical", "Shopping", "Photography", "Food", "Temples", "Adventure", "Museums", "Nightlife"];
const TRANSPORT_MODES = ["Bus", "Train", "Flight", "Cab", "Metro", "No Preference"];
const PACE_OPTIONS = ["Relaxed", "Moderate", "Packed"] as const;
const WAKE_OPTIONS = ["Early", "Standard", "Late"] as const;
const STYLE_OPTIONS = ["Budget", "Balanced", "Luxury"];
const FOOD_OPTIONS = ["No Preference", "Vegetarian", "Non Vegetarian", "Vegan", "Street Food", "Fine Dining"];
const HOTEL_OPTIONS = ["No Preference", "Budget Hotel", "3 Star", "4 Star", "5 Star", "Homestay"];
const MOBILITY_OPTIONS = ["None", "Limited walking", "Traveling with elderly", "Traveling with kids"];
const INDOOR_OUTDOOR = ["No Preference", "Prefer indoor", "Prefer outdoor"];

const PEOPLE_OPTIONS = [
  { label: "Solo", count: 1, icon: "🧍" },
  { label: "2 People", count: 2, icon: "👫" },
  { label: "Family", count: 4, icon: "👨‍👩‍👧‍👦" },
  { label: "Friends", count: 4, icon: "👥" },
  { label: "Group (6+)", count: 6, icon: "👨‍👨‍👦‍👦" },
];

interface FormData {
  description: string;
  currentLocation: string;
  destination: string;
  durationDays: number;
  arrivalTime: string;
  departureTime: string;
  peopleLabel: string;
  budget: number;
  travelStyle: string;
  pace: string;
  foodPreference: string;
  hotelPreference: string;
  interests: string[];
  transportPreference: string[];
  mobilityConstraint: string;
  wakeTimePreference: string;
  mustSeeText: string;
  safetyFlag: boolean;
  indoorOutdoorTolerance: string;
}

const INITIAL_FORM: FormData = {
  description: "",
  currentLocation: "",
  destination: "",
  durationDays: 2,
  arrivalTime: "",
  departureTime: "",
  peopleLabel: "2 People",
  budget: 5000,
  travelStyle: "Balanced",
  pace: "Moderate",
  foodPreference: "No Preference",
  hotelPreference: "No Preference",
  interests: ["Food", "Photography"],
  transportPreference: [],
  mobilityConstraint: "None",
  wakeTimePreference: "Standard",
  mustSeeText: "",
  safetyFlag: false,
  indoorOutdoorTolerance: "No Preference",
};

const STEPS = [
  { id: "basics", title: "Basics", subtitle: "Where, when & who", icon: Compass },
  { id: "preferences", title: "Preferences", subtitle: "Budget, pace & style", icon: Sparkles },
  { id: "details", title: "Details", subtitle: "Food, stay & interests", icon: HelpCircle },
];

export default function TripCreate() {
  const navigate = useNavigate();
  const { toast } = useToaster();
  const [form, setForm] = useState<FormData>(INITIAL_FORM);
  const [parsing, setParsing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const updateField = useCallback((name: keyof FormData, value: any) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (touched[name]) {
      validateField(name, value);
    }
  }, [touched]);

  const validateField = (name: string, value: any): string => {
    let error = "";
    switch (name) {
      case "currentLocation":
        if (!value.trim()) error = "Starting location is required";
        break;
      case "destination":
        if (!value.trim()) error = "Destination is required";
        break;
      case "durationDays":
        if (!value || value < 1) error = "Minimum 1 day required";
        else if (value > 30) error = "Maximum 30 days allowed";
        break;
      case "budget":
        if (!value || value < 1000) error = "Minimum budget ₹1,000";
        else if (value > 1000000) error = "Maximum budget ₹10,00,000";
        break;
      case "peopleLabel":
        if (!value) error = "Select number of travelers";
        break;
    }
    if (error) {
      setErrors((prev) => ({ ...prev, [name]: error }));
    } else {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    return error;
  };

  const validateStep = (step: number) => {
    const newErrors = { ...errors };
    let isValid = true;

    if (step === 0) {
      ["currentLocation", "destination", "durationDays", "peopleLabel"].forEach((field) => {
        const error = validateField(field, form[field as keyof FormData]);
        if (error) {
          newErrors[field] = error;
          isValid = false;
        }
      });
    } else if (step === 1) {
      if (!form.budget || form.budget < 1000) {
        newErrors.budget = "Minimum budget ₹1,000";
        isValid = false;
      }
    }

    setErrors(newErrors);
    setTouched((prev) => {
      const fields = step === 0
        ? ["currentLocation", "destination", "durationDays", "peopleLabel"]
        : step === 1
        ? ["budget", "travelStyle", "pace"]
        : [];
      return { ...prev, ...Object.fromEntries(fields.map((f) => [f, true])) };
    });

    return isValid;
  };

  const handleParseDescription = async () => {
    if (!form.description.trim()) return;
    setParsing(true);
    try {
      const res = await fetch("/api/trips/parse-description", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: form.description }),
      });
      const data = await res.json();
      const p = data.parsed;
      if (p) {
        const updates: Partial<FormData> = {};
        if (p.destination) updates.destination = p.destination;
        if (p.currentLocation) updates.currentLocation = p.currentLocation;
        if (p.durationDays) updates.durationDays = p.durationDays;
        if (p.budget) updates.budget = p.budget;
        if (p.travelStyle) updates.travelStyle = p.travelStyle;
        if (p.pace) updates.pace = p.pace;
        if (Array.isArray(p.interests)) updates.interests = p.interests;
        if (p.foodPreference) updates.foodPreference = p.foodPreference;
        setForm((prev) => ({ ...prev, ...updates }));
        toast({ type: "success", title: "Form filled!", message: "AI parsed your description" });
      }
    } catch {
      toast({ type: "error", title: "Could not parse", message: "Try adjusting your description" });
    } finally {
      setParsing(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validateStep(0) || !validateStep(1)) {
      setCurrentStep(0);
      return;
    }

    setErrors({});
    setSubmitting(true);
    const peopleCount = PEOPLE_OPTIONS.find((p) => p.label === form.peopleLabel)?.count ?? 1;

    try {
      const res = await fetch("/api/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentLocation: form.currentLocation,
          destination: form.destination,
          budget: form.budget,
          durationDays: form.durationDays,
          travelersCount: peopleCount,
          travelStyle: form.travelStyle,
          pace: form.pace,
          wakeTimePreference: form.wakeTimePreference,
          arrivalTime: form.arrivalTime || undefined,
          departureTime: form.departureTime || undefined,
          mobilityConstraint: form.mobilityConstraint,
          mustSee: form.mustSeeText.split(",").map((s) => s.trim()).filter(Boolean),
          safetyFlag: form.safetyFlag,
          indoorOutdoorTolerance: form.indoorOutdoorTolerance,
          interests: form.interests,
          foodPreference: form.foodPreference,
          hotelPreference: form.hotelPreference,
          transportPreference: form.transportPreference,
        }),
      });
      if (!res.ok) throw new Error("Could not create your trip. Please try again.");
      const data = await res.json();
      toast({ type: "success", title: "Trip created!", message: "Your itinerary is being generated" });
      navigate(`/trips/${data.tripId}`);
    } catch (err: any) {
      toast({ type: "error", title: "Failed to create trip", message: err.message });
      setSubmitting(false);
    }
  };

  const toggleArray = (field: "interests" | "transportPreference", value: string) => {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].includes(value)
        ? prev[field].filter((v) => v !== value)
        : [...prev[field], value],
    }));
  };

  const Chip = ({ active, onClick, children, className = "" }: { active: boolean; onClick: () => void; children: ReactNode; className?: string }) => (
    <button
      type="button"
      onClick={onClick}
      className={`chip ${active ? "active" : ""} ${className}`}
    >
      {children}
    </button>
  );

  const Section = ({ title, subtitle, children, collapsible = false, defaultOpen = true }: { title: string; subtitle?: string; children: ReactNode; collapsible?: boolean; defaultOpen?: boolean }) => {
    const [open, setOpen] = useState(defaultOpen);
    if (!collapsible) {
      return (
        <div className="border-t border-neutral-200 pt-6 mt-6 first:border-t-0 first:pt-0 first:mt-0">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display font-semibold text-neutral-900">{title}</h2>
              {subtitle && <p className="text-sm text-neutral-500 mt-1">{subtitle}</p>}
            </div>
          </div>
          {children}
        </div>
      );
    }
    return (
      <div className="border-t border-neutral-200 pt-6 mt-6 first:border-t-0 first:pt-0 first:mt-0">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="flex items-center justify-between gap-4 w-full"
          aria-expanded={open}
        >
          <div>
            <h2 className="font-display font-semibold text-neutral-900">{title}</h2>
            {subtitle && <p className="text-sm text-neutral-500 mt-1">{subtitle}</p>}
          </div>
          {open ? <ChevronUp className="w-5 h-5 text-neutral-400" /> : <ChevronDown className="w-5 h-5 text-neutral-400" />}
        </button>
        <div className={open ? "animate-in mt-4" : "hidden"}>{children}</div>
      </div>
    );
  };

  const Input = ({
    label,
    type = "text",
    name,
    value,
    onChange,
    onBlur,
    placeholder,
    error,
    icon: Icon,
    helper,
    className = "",
    ...props
  }: {
    label: string;
    type?: string;
    name: keyof FormData;
    value: any;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
    placeholder?: string;
    error?: string;
    icon?: React.ComponentType<{ className?: string }>;
    helper?: string;
    className?: string;
  } & React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className={className}>
      <label htmlFor={name} className="label">{label}</label>
      <div className="relative">
        {Icon && <Icon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" aria-hidden="true" />}
        <input
          id={name}
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          className={`input ${Icon ? "pl-11" : ""} ${error ? "input-error" : ""}`}
          aria-invalid={error ? "true" : "false"}
          aria-describedby={error ? `${name}-error` : helper ? `${name}-helper` : undefined}
          disabled={submitting}
          {...props}
        />
      </div>
      {error && <p id={`${name}-error`} className="error-text" role="alert">{error}</p>}
      {helper && !error && <p id={`${name}-helper`} className="helper-text">{helper}</p>}
    </div>
  );

  const Select = ({
    label,
    name,
    value,
    onChange,
    onBlur,
    options,
    error,
    helper,
    placeholder,
  }: {
    label: string;
    name: keyof FormData;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
    onBlur?: (e: React.FocusEvent<HTMLSelectElement>) => void;
    options: readonly string[];
    error?: string;
    helper?: string;
    placeholder?: string;
  }) => (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      <select
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        className={`input ${error ? "input-error" : ""}`}
        aria-invalid={error ? "true" : "false"}
        aria-describedby={error ? `${name}-error` : helper ? `${name}-helper` : undefined}
        disabled={submitting}
      >
        {placeholder && <option value="" disabled>{placeholder}</option>}
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
      {error && <p id={`${name}-error`} className="error-text" role="alert">{error}</p>}
      {helper && !error && <p id={`${name}-helper`} className="helper-text">{helper}</p>}
    </div>
  );

  const RangeInput = ({
    label,
    name,
    value,
    onChange,
    min,
    max,
    step,
    error,
    helper,
    formatValue,
  }: {
    label: string;
    name: keyof FormData;
    value: number;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    min: number;
    max: number;
    step: number;
    error?: string;
    helper?: string;
    formatValue?: (v: number) => string;
  }) => (
    <div>
      <div className="flex items-center justify-between mb-2">
        <label htmlFor={name} className="label mb-0">{label}</label>
        <span className="text-sm font-mono font-semibold text-primary-600 bg-primary-50 px-2 py-0.5 rounded-lg">
          {formatValue ? formatValue(value) : `₹${value.toLocaleString()}`}
        </span>
      </div>
      <div className="relative">
        <input
          type="range"
          id={name}
          name={name}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={onChange}
          className="w-full accent-primary-600 appearance-none h-2 bg-neutral-200 rounded-full cursor-pointer"
          aria-invalid={error ? "true" : "false"}
          disabled={submitting}
        />
        <div className="flex justify-between text-[10px] font-mono text-neutral-400 mt-2">
          <span>₹{min.toLocaleString()}</span>
          <span>₹{max.toLocaleString()}</span>
        </div>
      </div>
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(e as any)}
        className="mt-2 w-32 input text-center font-mono"
        disabled={submitting}
      />
      {error && <p className="error-text" role="alert">{error}</p>}
      {helper && !error && <p className="helper-text">{helper}</p>}
    </div>
  );

  const progress = ((currentStep + 1) / STEPS.length) * 100;

  return (
    <div className="min-h-screen bg-neutral-50">
      <Header
        showBack
        backHref="/dashboard"
        title="Plan a new trip"
        subtitle="Create your perfect itinerary in minutes"
      />

      {/* Progress Bar */}
      <div className="sticky top-16 z-40 bg-white/80 backdrop-blur-xl border-b border-neutral-200 px-4 sm:px-6 hidden md:block">
        <div className="container-page" style={{ maxWidth: "48rem" }}>
          <div className="flex items-center gap-4">
            {STEPS.map((step, i) => (
              <div key={step.id} className="flex-1 relative">
                <div className="flex items-center justify-center">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold transition-all ${
                      i < currentStep
                        ? "bg-primary-600 text-white"
                        : i === currentStep
                        ? "bg-primary-100 text-primary-600 ring-4 ring-primary-100"
                        : "bg-neutral-200 text-neutral-400"
                    }`}
                  >
                    {i < currentStep ? <CheckCircle2 className="w-5 h-5" /> : <span>{i + 1}</span>}
                  </div>
                </div>
                {i < STEPS.length - 1 && (
                  <div className="absolute top-5 left-1/2 w-full h-1 -translate-x-1/2 -translate-y-1/2">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        backgroundColor: i < currentStep ? "var(--color-primary-500)" : "var(--color-neutral-200)",
                        transformOrigin: "left center",
                        transform: `scaleX(${i < currentStep ? 1 : 0})`,
                      }}
                    />
                  </div>
                )}
                <p className={`text-center text-xs font-medium mt-2 ${i <= currentStep ? "text-neutral-900" : "text-neutral-400"}`}>
                  {step.title}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <main className="container-page py-8" style={{ maxWidth: "48rem" }}>
        <form onSubmit={handleSubmit} className="card card-elevated p-6 md:p-8" noValidate>
          {/* AI Description Parser */}
          <div className="mb-8 p-5 bg-primary-25 border border-primary-100 rounded-2xl">
            <label className="flex items-center gap-2 font-semibold text-neutral-900 mb-3">
              <Sparkles className="w-5 h-5 text-primary-600" />
              Describe your trip in your own words (optional)
            </label>
            <div className="flex gap-3">
              <textarea
                value={form.description}
                onChange={(e) => updateField("description", e.target.value)}
                placeholder="e.g. Weekend trip to Coorg under ₹3000, love nature and waterfalls"
                className="flex-1 input min-h-[80px] resize-none"
                rows={2}
                disabled={parsing || submitting}
              />
              <button
                type="button"
                onClick={handleParseDescription}
                disabled={parsing || !form.description.trim() || submitting}
                className="btn btn-primary whitespace-nowrap self-end mb-1"
              >
                {parsing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Fill form
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Fill form
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Steps */}
          <div className="space-y-6">
            {/* Step 1: Basics */}
            {currentStep === 0 && (
              <>
                <Section title="Where & when" subtitle="Your route and dates">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Input
                      label="Starting from"
                      name="currentLocation"
                      value={form.currentLocation}
                      onChange={(e) => updateField("currentLocation", e.target.value)}
                      onBlur={(e) => { setTouched((p) => ({ ...p, currentLocation: true })); validateField("currentLocation", e.target.value); }}
                      placeholder="e.g. Bangalore"
                      error={errors.currentLocation}
                      icon={MapPin}
                    />
                    <Input
                      label="Destination"
                      name="destination"
                      value={form.destination}
                      onChange={(e) => updateField("destination", e.target.value)}
                      onBlur={(e) => { setTouched((p) => ({ ...p, destination: true })); validateField("destination", e.target.value); }}
                      placeholder="e.g. Goa"
                      error={errors.destination}
                      icon={MapPin}
                    />
                  </div>
                  <div className="grid sm:grid-cols-3 gap-4 mt-4">
                    <Input
                      label="Days"
                      type="number"
                      name="durationDays"
                      value={form.durationDays}
                      onChange={(e) => updateField("durationDays", Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                      onBlur={(e) => { setTouched((p) => ({ ...p, durationDays: true })); validateField("durationDays", Number(e.target.value)); }}
                      placeholder="2"
                      error={errors.durationDays}
                      icon={Calendar}
                      min={1}
                      max={30}
                    />
                    <Input
                      label="Arrival time (optional)"
                      type="time"
                      name="arrivalTime"
                      value={form.arrivalTime}
                      onChange={(e) => updateField("arrivalTime", e.target.value)}
                      error={errors.arrivalTime}
                      icon={Calendar}
                    />
                    <Input
                      label="Departure time (optional)"
                      type="time"
                      name="departureTime"
                      value={form.departureTime}
                      onChange={(e) => updateField("departureTime", e.target.value)}
                      error={errors.departureTime}
                      icon={Calendar}
                    />
                  </div>
                </Section>

                <Section title="Who's traveling" subtitle="Number of people">
                  <div className="flex flex-wrap gap-2.5">
                    {PEOPLE_OPTIONS.map((p) => (
                      <Chip
                        key={p.label}
                        active={form.peopleLabel === p.label}
                        onClick={() => { updateField("peopleLabel", p.label); setTouched((t) => ({ ...t, peopleLabel: true })); }}
                        className="gap-2"
                      >
                        <span aria-hidden="true">{p.icon}</span>
                        {p.label}
                      </Chip>
                    ))}
                  </div>
                  {errors.peopleLabel && touched.peopleLabel && (
                    <p className="error-text mt-2" role="alert">{errors.peopleLabel}</p>
                  )}
                </Section>
              </>
            )}

            {/* Step 2: Preferences */}
            {currentStep === 1 && (
              <>
                <Section title="Budget & style" subtitle="How much and how you like to travel">
                  <RangeInput
                    label="Total budget (₹)"
                    name="budget"
                    value={form.budget}
                    onChange={(e) => {
                      const val = Math.max(1000, Math.min(1000000, Number(e.target.value) || 1000));
                      updateField("budget", val);
                    }}
                    min={1000}
                    max={1000000}
                    step={500}
                    error={errors.budget}
                    formatValue={(v) => `₹${v.toLocaleString()}`}
                    helper="Total for the entire trip including stay, food, transport & activities"
                  />

                  <div className="mt-6">
                    <label className="label">Travel style</label>
                    <div className="flex flex-wrap gap-2.5">
                      {STYLE_OPTIONS.map((s) => (
                        <Chip
                          key={s}
                          active={form.travelStyle === s}
                          onClick={() => updateField("travelStyle", s)}
                        >
                          {s}
                        </Chip>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6">
                    <label className="label">Pace</label>
                    <div className="flex flex-wrap gap-2.5">
                      {PACE_OPTIONS.map((p) => (
                        <Chip
                          key={p}
                          active={form.pace === p}
                          onClick={() => updateField("pace", p)}
                        >
                          {p}
                        </Chip>
                      ))}
                    </div>
                    <p className="helper-text mt-2">Relaxed = fewer activities, more downtime. Packed = maximum sightseeing.</p>
                  </div>
                </Section>

                <Section title="Schedule preferences" subtitle="Fine-tune your daily rhythm" collapsible defaultOpen={true}>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Select
                      label="Wake-up preference"
                      name="wakeTimePreference"
                      value={form.wakeTimePreference}
                      onChange={(e) => updateField("wakeTimePreference", e.target.value)}
                      options={WAKE_OPTIONS}
                    />
                    <Select
                      label="Mobility needs"
                      name="mobilityConstraint"
                      value={form.mobilityConstraint}
                      onChange={(e) => updateField("mobilityConstraint", e.target.value)}
                      options={MOBILITY_OPTIONS}
                    />
                  </div>
                  <div className="mt-4">
                    <label className="label">Indoor/Outdoor preference</label>
                    <div className="flex flex-wrap gap-2.5">
                      {INDOOR_OUTDOOR.map((o) => (
                        <Chip
                          key={o}
                          active={form.indoorOutdoorTolerance === o}
                          onClick={() => updateField("indoorOutdoorTolerance", o)}
                        >
                          {o}
                        </Chip>
                      ))}
                    </div>
                  </div>
                </Section>
              </>
            )}

            {/* Step 3: Details */}
            {currentStep === 2 && (
              <>
                <Section title="Food & stay" subtitle="Dining and accommodation preferences">
                  <div>
                    <label className="label">Food preference</label>
                    <div className="flex flex-wrap gap-2.5">
                      {FOOD_OPTIONS.map((f) => (
                        <Chip
                          key={f}
                          active={form.foodPreference === f}
                          onClick={() => updateField("foodPreference", f)}
                        >
                          {f}
                        </Chip>
                      ))}
                    </div>
                  </div>
                  <div className="mt-6">
                    <label className="label">Hotel preference</label>
                    <div className="flex flex-wrap gap-2.5">
                      {HOTEL_OPTIONS.map((h) => (
                        <Chip
                          key={h}
                          active={form.hotelPreference === h}
                          onClick={() => updateField("hotelPreference", h)}
                        >
                          {h}
                        </Chip>
                      ))}
                    </div>
                  </div>
                </Section>

                <Section title="Interests & transport" subtitle="What you love and how you move" collapsible defaultOpen={true}>
                  <div>
                    <label className="label">Interests</label>
                    <div className="flex flex-wrap gap-2.5">
                      {INTERESTS.map((i) => (
                        <Chip
                          key={i}
                          active={form.interests.includes(i)}
                          onClick={() => toggleArray("interests", i)}
                        >
                          {i}
                        </Chip>
                      ))}
                    </div>
                  </div>
                  <div className="mt-6">
                    <label className="label">Transport preference</label>
                    <div className="flex flex-wrap gap-2.5">
                      {TRANSPORT_MODES.map((t) => (
                        <Chip
                          key={t}
                          active={form.transportPreference.includes(t)}
                          onClick={() => toggleArray("transportPreference", t)}
                        >
                          {t}
                        </Chip>
                      ))}
                    </div>
                  </div>
                </Section>

                <Section title="Special requests" subtitle="Optional details" collapsible defaultOpen={false}>
                  <Input
                    label="Must-see places (comma separated)"
                    name="mustSeeText"
                    value={form.mustSeeText}
                    onChange={(e) => updateField("mustSeeText", e.target.value)}
                    placeholder="e.g. Mysore Palace, Chamundi Hill, Brindavan Gardens"
                    icon={MapPin}
                    helper="We'll prioritize these in your itinerary"
                  />

                  <div className="mt-6 flex items-start gap-3">
                    <input
                      type="checkbox"
                      id="safetyFlag"
                      checked={form.safetyFlag}
                      onChange={(e) => updateField("safetyFlag", e.target.checked)}
                      className="mt-1 w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                    />
                    <label htmlFor="safetyFlag" className="text-sm text-neutral-700 leading-relaxed">
                      <strong>Enable solo / women-safety mode</strong> — avoids late-night walking, prefers verified cabs after dark, suggests well-lit areas
                    </label>
                  </div>
                </Section>
              </>
            )}

            {/* Error Display */}
            {Object.keys(errors).length > 0 && (
              <div className="p-4 bg-danger-50 border border-danger-200 rounded-xl flex items-start gap-3">
                <XCircle className="w-5 h-5 text-danger-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-danger-700">Please fix the errors above</p>
                  <p className="text-sm text-danger-600 mt-1">Fields marked in red need attention before continuing.</p>
                </div>
              </div>
            )}
          </div>

          {/* Navigation */}
          <div className="flex justify-between mt-10 pt-6 border-t border-neutral-200">
            <button
              type="button"
              onClick={() => setCurrentStep((s) => Math.max(0, s - 1))}
              disabled={currentStep === 0 || submitting}
              className="btn btn-secondary"
            >
              <ChevronDown className="w-4 h-4 rotate-180" />
              Back
            </button>

            <div className="flex items-center gap-4">
              {currentStep < STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    if (validateStep(currentStep)) {
                      setCurrentStep((s) => Math.min(STEPS.length - 1, s + 1));
                    }
                  }}
                  disabled={submitting}
                  className="btn btn-primary"
                >
                  Continue
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-primary btn-lg"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Building your itinerary…
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-5 h-5" />
                      Build my itinerary
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </form>

        {/* Footer Hint */}
        <p className="text-center text-sm text-neutral-500 mt-6">
          Free to use · No credit card · Your data stays private
        </p>
      </main>
    </div>
  );
}