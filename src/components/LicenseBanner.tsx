import { Alert, Button } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { formatCents } from '../utils/currency';

/**
 * Faixa fixa com a situação da licença: dias restantes do teste, pagamento
 * pendente ou acesso bloqueado. Some quando não há nada a avisar.
 */
export function LicenseBanner() {
  const navigate = useNavigate();
  const location = useLocation();
  const subscription = useAuthStore((s) => s.user?.subscription);
  const isMaster = useAuthStore((s) => s.user?.role === 'MASTER');

  // A própria tela de assinatura já explica a situação em detalhe.
  if (location.pathname === '/assinatura') return null;
  if (!subscription || subscription.licenseExempt) return null;
  if (subscription.managedByOwner && subscription.hasAccess) return null;

  const price = formatCents(subscription.priceCents, subscription.currency);
  const days = subscription.daysLeft ?? 0;

  const notice = (() => {
    if (!subscription.hasAccess) {
      return {
        type: 'error' as const,
        text: subscription.managedByOwner
          ? `Acesso bloqueado: a licença mantida por ${subscription.ownerName ?? 'o administrador do espaço'} está pendente.`
          : 'Seu período de teste terminou. Assine a licença para voltar a usar o painel.',
      };
    }
    if (subscription.inTrial) {
      return {
        type: days <= 3 ? ('warning' as const) : ('info' as const),
        text: `Teste grátis: ${days} dia(s) restante(s). Depois, a licença custa ${price}/mês.`,
      };
    }
    if (subscription.status === 'PAST_DUE') {
      return {
        type: 'warning' as const,
        text: 'Não conseguimos confirmar a última cobrança. Atualize o pagamento para não perder o acesso.',
      };
    }
    if (subscription.status === 'CANCELED') {
      return {
        type: 'warning' as const,
        text: `Assinatura cancelada: seu acesso vale por mais ${days} dia(s).`,
      };
    }
    return null;
  })();

  if (!notice) return null;

  return (
    <Alert
      banner
      type={notice.type}
      showIcon
      message={notice.text}
      action={
        isMaster ? (
          <Button
            size="small"
            type="link"
            onClick={() => navigate('/assinatura')}
          >
            Ver assinatura
          </Button>
        ) : null
      }
    />
  );
}
