import { Banknote, CreditCard, Smartphone } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { MobileNetwork, PaymentMethod } from "@/lib/api";
import { formatTzs, formatUsd } from "@/data/pricing";

const METHODS: {
  id: PaymentMethod;
  title: string;
  subtitle: string;
  icon: typeof CreditCard;
}[] = [
  {
    id: "card",
    title: "Visa or Mastercard",
    subtitle: "Pay securely online in USD",
    icon: CreditCard,
  },
  {
    id: "mobile_money",
    title: "Mobile money",
    subtitle: "M-Pesa, Tigo Pesa, or Airtel Money in TZS",
    icon: Smartphone,
  },
  {
    id: "cash",
    title: "Pay in cash",
    subtitle: "We'll confirm your booking before you stay",
    icon: Banknote,
  },
];

export function PaymentMethodSelector({
  value,
  onChange,
  totalUsd,
  totalTzs,
  mobileMoneyNumber,
  onMobileMoneyNumber,
  mobileNetwork,
  onMobileNetwork,
  stripeReady = true,
  mobileReady = true,
}: {
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
  totalUsd: number;
  totalTzs: number;
  mobileMoneyNumber: string;
  onMobileMoneyNumber: (value: string) => void;
  mobileNetwork: MobileNetwork;
  onMobileNetwork: (value: MobileNetwork) => void;
  stripeReady?: boolean;
  mobileReady?: boolean;
}) {
  return (
    <div className="space-y-3">
      <RadioGroup value={value} onValueChange={(next) => onChange(next as PaymentMethod)} className="gap-3">
        {METHODS.map((method) => {
          const Icon = method.icon;
          const selected = value === method.id;
          const ready =
            method.id === "card" ? stripeReady : method.id === "mobile_money" ? mobileReady : true;
          return (
            <label
              key={method.id}
              className={
                "flex items-start gap-4 rounded-2xl border p-4 cursor-pointer transition " +
                (selected ? "border-gold bg-gold/5 shadow-soft" : "border-border/60 hover:border-gold/50") +
                (ready ? "" : " opacity-70")
              }
            >
              <RadioGroupItem value={method.id} className="mt-1" />
              <div className="flex-1">
                <div className="flex items-center gap-2 font-semibold">
                  <Icon className="w-4 h-4 text-gold" />
                  {method.title}
                </div>
                <p className="text-sm text-muted-foreground mt-1">{method.subtitle}</p>
                {!ready && (
                  <p className="text-xs text-destructive mt-1">
                    {method.id === "card"
                      ? "Add STRIPE_SECRET_KEY to .env, then restart the server."
                      : "Add FLW_SECRET_KEY to .env, then restart the server."}
                  </p>
                )}
                {method.id === "card" && (
                  <p className="text-sm font-semibold mt-2">{formatUsd(totalUsd)}</p>
                )}
                {method.id === "mobile_money" && (
                  <p className="text-sm font-semibold mt-2">{formatTzs(totalTzs)}</p>
                )}
              </div>
            </label>
          );
        })}
      </RadioGroup>

      {value === "mobile_money" && (
        <div className="rounded-2xl border border-border/60 p-4 space-y-4">
          <label className="block">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
              Network
            </span>
            <select
              value={mobileNetwork}
              onChange={(e) => onMobileNetwork(e.target.value as MobileNetwork)}
              className="w-full bg-transparent border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-gold"
            >
              <option value="VODACOM">Vodacom M-Pesa</option>
              <option value="TIGO">Tigo Pesa</option>
              <option value="AIRTEL">Airtel Money</option>
            </select>
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
              Mobile number
            </span>
            <input
              required
              type="tel"
              inputMode="tel"
              placeholder="0754 000 000"
              value={mobileMoneyNumber}
              onChange={(e) => onMobileMoneyNumber(e.target.value)}
              className="w-full bg-transparent border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-gold"
            />
            <p className="text-xs text-muted-foreground mt-2">
              We'll send a payment request to this Tanzania number.
            </p>
          </label>
        </div>
      )}

      {value === "cash" && (
        <p className="text-sm text-muted-foreground leading-relaxed">
          Cash bookings stay pending until Aggiestays confirms availability. Pay in cash at check-in after you receive confirmation.
        </p>
      )}
    </div>
  );
}
