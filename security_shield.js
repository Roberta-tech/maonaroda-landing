/**
 * MÃO NA RODA — PROTOCOLO DE BLINDAGEM E SEGURANÇA MÁXIMA CLIENT-SIDE
 * Impetus Tecnologia — Defesa em Profundidade contra Inspeção & F12
 * 
 * Camadas de Proteção:
 * 1. Desativação Completa de Console & Logs (Zero vazamento de dados no F12)
 * 2. Bloqueio Estrito de Teclas de Atalho de Inspeção (F12, Ctrl+Shift+I/J/C/K, Ctrl+U, Ctrl+S, Ctrl+P)
 * 3. Bloqueio de Clique com Botão Direito & Menu de Contexto
 * 4. Detecção Ativa de DevTools por Geometria com Auto-Clear Contínuo
 * 5. Proteção Anti-Clickjacking (Iframe Sandboxing)
 * 6. Proteção contra Arraste de Imagens e Ativos Proprietários
 */

(function () {
    'use strict';

    let _lastForensicLogTs = 0;
    function sendForensicSecurityAlert(actionDesc) {
        try {
            const now = Date.now();
            if (now - _lastForensicLogTs < 8000) return;
            _lastForensicLogTs = now;

            // Rastreamento em tempo real no Google Analytics 4 (GA4)
            try {
                if (typeof window.gtag === 'function') {
                    window.gtag('event', 'alerta_seguranca_web', {
                        event_category: 'cybersecurity',
                        event_label: actionDesc,
                        page_path: window.location.pathname || '/',
                        transport_type: 'beacon'
                    });
                }
            } catch (_) {}

            let userEmail = 'visitante_web';
            try {
                if (window.firebase && typeof window.firebase.auth === 'function' && window.firebase.auth().currentUser) {
                    userEmail = window.firebase.auth().currentUser.email || window.firebase.auth().currentUser.uid || 'autenticado_web';
                }
            } catch (_) {}

            fetch('https://ipwho.is/?fields=ip,country,region,city')
                .then(function (r) { return r.json(); })
                .catch(function () { return {}; })
                .then(function (geo) {
                    const logId = now + '_auditoria_forense';
                    const locInfo = geo && geo.ip ? ('IP: ' + geo.ip + ' | Local: ' + (geo.city || '') + '-' + (geo.region || '') + ', ' + (geo.country || '')) : 'Origem Web';
                    const detailsStr = locInfo + ' | Página: ' + (window.location.pathname || '/') + ' | Navegador: ' + (navigator.userAgent || '').substring(0, 140);
                    const payload = {
                        fields: {
                            id: { stringValue: logId },
                            severity: { stringValue: 'WARNING' },
                            category: { stringValue: 'AUDITORIA_FORENSE' },
                            message: { stringValue: '🛡️ Bloqueio de Segurança: ' + actionDesc + ' (' + userEmail + ')' },
                            details: { stringValue: detailsStr },
                            userEmail: { stringValue: userEmail },
                            platform: { stringValue: 'Web Security Shield' },
                            timestamp: { stringValue: new Date(now).toISOString() }
                        }
                    };
                    fetch('https://firestore.googleapis.com/v1/projects/impetus-mvp/databases/(default)/documents/logs_sistema?documentId=' + logId, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(payload)
                    }).catch(function () {});
                });
        } catch (_) {}
    }

    // Expõe gatilho seguro de auditoria forense para módulos internos da Torre Master
    try {
        Object.defineProperty(window, '__mnrReportSecurityEvent', {
            value: function (desc) {
                sendForensicSecurityAlert(String(desc || 'Evento de segurança'));
            },
            writable: false,
            configurable: false
        });
    } catch (_) {}

    const IS_MASTER_LOCKDOWN =
        window.__MNR_MASTER_LOCKDOWN__ === true ||
        /\/master\.html$/i.test(window.location.pathname || '');

    let _lockdownTriggered = false;
    function triggerMasterSecurityLockdown(reason) {
        if (!IS_MASTER_LOCKDOWN || _lockdownTriggered) return;
        _lockdownTriggered = true;
        sendForensicSecurityAlert('LOCKDOWN TORRE MASTER: ' + reason);
        try {
            if (typeof window.__mnrEmergencyLockdown === 'function') {
                window.__mnrEmergencyLockdown(reason);
            }
        } catch (_) {}
        try {
            if (window.firebase && typeof window.firebase.auth === 'function' && window.firebase.auth().currentUser) {
                window.firebase.auth().signOut().catch(function () {});
            }
        } catch (_) {}
        try { sessionStorage.clear(); } catch (_) {}

        try {
            const existing = document.getElementById('mnrSecurityLockdownOverlay');
            if (existing) return;
            const overlay = document.createElement('div');
            overlay.id = 'mnrSecurityLockdownOverlay';
            overlay.setAttribute(
                'style',
                'position:fixed;inset:0;z-index:2147483647;background:#05070C;color:#FFFFFF;display:flex;align-items:center;justify-content:center;padding:24px;font-family:Plus Jakarta Sans,system-ui,-apple-system,sans-serif;text-align:center;'
            );
            overlay.innerHTML =
                '<div style="max-width:460px;background:#0E131F;border:1px solid rgba(255,61,113,0.45);border-radius:18px;padding:32px;box-shadow:0 25px 60px rgba(0,0,0,0.85);">' +
                '<div style="font-size:38px;margin-bottom:12px;">🛡️</div>' +
                '<h2 style="font-size:20px;font-weight:800;color:#FF3D71;margin:0 0 10px;">Sessão Encerrada — Blindagem Ativa</h2>' +
                '<p style="font-size:13px;line-height:1.55;color:#CBD5E1;margin:0 0 18px;">Inspeção de navegador (DevTools/F12) detectada na Torre Master. Por segurança, sua sessão foi encerrada, a memória local foi limpa e este evento foi registrado na Auditoria Forense.</p>' +
                '<button id="mnrReloadAfterLockdown" style="background:linear-gradient(135deg,#00E5FF,#FF2E93);color:#05070C;border:none;border-radius:10px;padding:11px 20px;font-weight:800;font-size:13px;cursor:pointer;">Fechei o inspetor — Recarregar</button>' +
                '</div>';
            (document.body || document.documentElement).appendChild(overlay);
            const btn = document.getElementById('mnrReloadAfterLockdown');
            if (btn) {
                btn.addEventListener('click', function () {
                    window.location.reload();
                });
            }
        } catch (_) {}
    }

    // 1. Desativar completamente todos os métodos de console para evitar vazamento de memória e dados
    if (window.console) {
        const noop = function () {};
        const consoleMethods = [
            'log', 'debug', 'info', 'warn', 'error', 'table', 'trace',
            'dir', 'dirxml', 'group', 'groupCollapsed', 'groupEnd',
            'time', 'timeLog', 'timeEnd', 'assert', 'profile', 'profileEnd', 'count'
        ];
        consoleMethods.forEach(function (method) {
            try {
                window.console[method] = noop;
            } catch (_) {}
        });
        try {
            Object.freeze(window.console);
        } catch (_) {}
    }

    // 2. Bloquear Clique com Botão Direito (Menu de Contexto)
    document.addEventListener('contextmenu', function (e) {
        e.preventDefault();
        e.stopPropagation();
        return false;
    }, { capture: true });

    // 3. Bloquear Teclas de Atalho de Inspeção de Código (Windows, Linux, Mac)
    document.addEventListener('keydown', function (e) {
        // F12
        if (e.keyCode === 123 || e.key === 'F12') {
            sendForensicSecurityAlert('Tentativa de abrir DevTools (Tecla F12)');
            e.preventDefault();
            e.stopPropagation();
            if (IS_MASTER_LOCKDOWN) triggerMasterSecurityLockdown('Tecla F12 pressionada');
            return false;
        }

        const isCtrlOrMeta = e.ctrlKey || e.metaKey;
        const key = (e.key || '').toLowerCase();

        // Ctrl + Shift + I / J / C / K / E (Windows/Linux) e Cmd + Opt + I / J / C / U (Mac)
        if (
            (isCtrlOrMeta && e.shiftKey && (key === 'i' || key === 'j' || key === 'c' || key === 'k' || key === 'e')) ||
            (e.metaKey && e.altKey && (key === 'i' || key === 'j' || key === 'c' || key === 'u'))
        ) {
            sendForensicSecurityAlert('Tentativa de Inspeção de Código (Atalho DevTools: ' + key.toUpperCase() + ')');
            e.preventDefault();
            e.stopPropagation();
            if (IS_MASTER_LOCKDOWN) triggerMasterSecurityLockdown('Atalho de DevTools bloqueado');
            return false;
        }

        // Ctrl + U (Exibir código-fonte original)
        if (isCtrlOrMeta && key === 'u') {
            sendForensicSecurityAlert('Tentativa de exibir Código-Fonte (Ctrl+U)');
            e.preventDefault();
            e.stopPropagation();
            if (IS_MASTER_LOCKDOWN) triggerMasterSecurityLockdown('Tentativa de ver código-fonte');
            return false;
        }

        // Ctrl + S (Salvar página completa / scraping)
        if (isCtrlOrMeta && key === 's') {
            sendForensicSecurityAlert('Tentativa de Clonar/Salvar Página (Ctrl+S)');
            e.preventDefault();
            e.stopPropagation();
            return false;
        }

        // Ctrl + P (Imprimir / salvar PDF de tela)
        if (isCtrlOrMeta && key === 'p') {
            sendForensicSecurityAlert('Tentativa de Imprimir/Exportar PDF (Ctrl+P)');
            e.preventDefault();
            e.stopPropagation();
            return false;
        }
    }, { capture: true });

    // 3b. Na Torre Master: bloquear cópia/recorte de dados sensíveis fora de campos de formulário
    if (IS_MASTER_LOCKDOWN) {
        ['copy', 'cut'].forEach(function (evName) {
            document.addEventListener(evName, function (e) {
                const tag = (e.target && e.target.tagName ? e.target.tagName : '').toUpperCase();
                const isEditable = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.closest && e.target.closest('.allow-select'));
                if (!isEditable) {
                    e.preventDefault();
                    e.stopPropagation();
                    return false;
                }
            }, { capture: true });
        });
    }

    // 4. Bloquear Arraste de Imagens e Ativos
    document.addEventListener('dragstart', function (e) {
        e.preventDefault();
        return false;
    }, { capture: true });

    // 5. Detecção Ativa e Limpeza Automática Contínua de DevTools (com Lockdown na Torre Master)
    let devToolsOpen = false;
    const threshold = 220;

    function monitorDevTools() {
        // Evita falsos positivos em telas muito estreitas/mobile ou zoom do navegador (125%, 150%, 175%+)
        if (!window.outerWidth || !window.innerWidth || window.innerWidth < 360) return;
        if (window.visualViewport && window.visualViewport.scale > 1.05) return;

        const dpr = window.devicePixelRatio || 1;
        const widthRatio = window.outerWidth / window.innerWidth;
        const heightRatio = window.outerHeight / window.innerHeight;
        if (dpr > 1.05 && widthRatio > 1.08 && heightRatio > 1.15 && Math.abs(widthRatio - heightRatio) < 0.35) {
            devToolsOpen = false;
            return;
        }

        const widthDiff = window.outerWidth - window.innerWidth;
        const heightDiff = window.outerHeight - window.innerHeight;

        if (widthDiff > threshold || heightDiff > threshold) {
            if (!devToolsOpen) {
                devToolsOpen = true;
                try {
                    if (window.console && typeof window.console.clear === 'function') {
                        window.console.clear();
                    }
                } catch (_) {}
                if (IS_MASTER_LOCKDOWN) {
                    triggerMasterSecurityLockdown('Painel DevTools acoplado detectado');
                }
            }
        } else {
            devToolsOpen = false;
        }
    }

    window.addEventListener('resize', monitorDevTools, { passive: true });
    if (IS_MASTER_LOCKDOWN) {
        setInterval(monitorDevTools, 1200);
    } else if ('requestIdleCallback' in window) {
        setInterval(function() {
            window.requestIdleCallback(monitorDevTools, { timeout: 1000 });
        }, 3000);
    } else {
        setInterval(monitorDevTools, 3000);
    }

    // 6. Anti-Clickjacking: Impedir carregamento dentro de iframes externos maliciosos
    if (window.top !== window.self) {
        try {
            window.top.location = window.self.location;
        } catch (e) {
            document.documentElement.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100vh;background:#0A0B0E;color:#00E5FF;font-family:sans-serif;font-weight:bold;">Acesso protegido — Mão na Roda (Impetus Tecnologia)</div>';
        }
    }

    // 7. Proteção Anti-Clonagem de Domínio (Domain Pinning)
    try {
        const host = (window.location.hostname || '').toLowerCase();
        const allowedHosts = [
            'appmaonaroda.com.br',
            'www.appmaonaroda.com.br',
            'maonaroda.com.br',
            'www.maonaroda.com.br',
            'roberta-tech.github.io',
            'localhost',
            '127.0.0.1'
        ];
        const isAllowed = !host || allowedHosts.includes(host) || host.endsWith('.firebaseapp.com') || host.endsWith('.web.app');
        if (!isAllowed) {
            window.location.replace('https://appmaonaroda.com.br/');
        }
    } catch (_) {}
})();
