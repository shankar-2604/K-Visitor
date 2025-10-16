interface PassData {
  visitorName: string;
  visitorPhone: string;
  company?: string;
  hostName: string;
  photoUrl?: string;
  tenantName?: string;
  checkInTime: string;
  validUntil: string;
}

export function generatePassHTML(data: PassData): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: #f5f3ef;
      padding: 40px 20px;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
    }

    .pass {
      width: 400px;
      background: white;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 10px 40px rgba(44, 40, 38, 0.15);
      border: 2px solid #6B625A;
    }

    .header {
      background: linear-gradient(135deg, #6B625A 0%, #4A4139 100%);
      padding: 30px;
      text-align: center;
      position: relative;
    }

    .logo {
      width: 100px;
      height: 100px;
      margin: 0 auto 16px;
      display: block;
    }

    .header h1 {
      font-size: 28px;
      font-weight: bold;
      color: white;
      margin-bottom: 6px;
      letter-spacing: 2px;
      font-family: 'Playfair Display', serif;
    }

    .header p {
      font-size: 14px;
      color: #E8E3DB;
    }

    .content {
      padding: 30px;
    }

    .photo-section {
      text-align: center;
      margin-bottom: 30px;
    }

    .photo {
      width: 140px;
      height: 140px;
      border-radius: 50%;
      border: 4px solid #6B625A;
      object-fit: cover;
      margin: 0 auto;
      display: block;
      background: #F5F3EF;
    }

    .no-photo {
      width: 140px;
      height: 140px;
      border-radius: 50%;
      border: 4px solid #6B625A;
      background: #F5F3EF;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 48px;
      color: #6B625A;
      font-weight: bold;
    }

    .info-section {
      margin-bottom: 25px;
    }

    .info-row {
      display: flex;
      justify-content: space-between;
      padding: 12px 0;
      border-bottom: 1px solid #E8E3DB;
    }

    .info-row:last-child {
      border-bottom: none;
    }

    .label {
      font-size: 13px;
      font-weight: 600;
      color: #6B625A;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .value {
      font-size: 15px;
      font-weight: 600;
      color: #2C2826;
      text-align: right;
      max-width: 200px;
      word-wrap: break-word;
    }

    .validity-section {
      background: linear-gradient(135deg, #F5F3EF 0%, #E8E3DB 100%);
      border-radius: 12px;
      padding: 20px;
      margin-bottom: 20px;
    }

    .validity-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 10px;
    }

    .validity-row:last-child {
      margin-bottom: 0;
    }

    .validity-label {
      font-size: 12px;
      font-weight: 600;
      color: #6B625A;
      text-transform: uppercase;
    }

    .validity-value {
      font-size: 13px;
      font-weight: bold;
      color: #2C2826;
    }

    .footer {
      background: #f59e0b;
      padding: 16px;
      text-align: center;
    }

    .footer-text {
      font-size: 12px;
      font-weight: 600;
      color: white;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .qr-note {
      text-align: center;
      font-size: 11px;
      color: #9C8F82;
      margin-top: 10px;
      font-style: italic;
    }

    @media print {
      body {
        background: white;
        padding: 0;
      }

      .pass {
        box-shadow: none;
        page-break-inside: avoid;
      }
    }
  </style>
  <title>Visitor Pass - ${data.visitorName}</title>
</head>
<body>
  <div class="pass">
    <div class="header">
      <img src="data:image/png;base64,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d/7uP77y6g+///qWm/7zlbX//fTa//znP6z9h2tX/7n3f77+4+8/t/aBG77z+z9+4o4nHrv6u0/e+rO7P/S933ztyuu+ct9vP/Wlb9919bfvfu9Vf//DR664+t4//I9rH3n6b79x5yPPXPOdNz777zMv+Y87zvzqHdf85+W333nD5/+w4VM3rfvH+67e8j+vXvvoV76+bu8v/3Hjq/d/dcPW67+zfs+3bvjDnlt++OjeO64//OqDR9f3P/nGgMr9bz8M3vrf9dJ/V1/jj/wv3cf/2feH/+f/+q/xP3/ld//42X95+EfLb/3eiqu/9T+uXvO5h57/39/4xbKbb/+I2HLN+6/4tx8vf+c8N5q9fgWw8S/qL/G2GVab+M88abjPv2T4Y/71/qVDf3X+wPUXHPnU3u+cveMbZ+//wmn7P7do79c67G+fkr5nQfqOpanblqVun+/+enn61uXO7avd206fsf06d9XrM/xrp73xr+tOP7Zm6Q+vm3X1vVO/9IOpf3//1M888YE13+x6z8LPpy+c87XUeTMuz5w17V/suc6XrBnuldbM6Uu47jsvvfPue7Zd949fuf3p//njj6/57SPXXPPLhz7zr3c88Dc3f+/xzz308I0feeilG6+6Zf3Tl9/6/ENf/Y9HHv/8v/701evu+NK3nnvy5ofuWPOZWzbcse8vP/qDvb94du///OhN6z91zU9efM8zd/7x0V+sv/LeL/364ec+++DGXZf8/PVNX/jKxc9sWb3+la9e+tLeZ++85+krH9jfvzl/+wcu3vGnl+7fc+8dzz75L09lP/aXj7++9tYHP3/nE1uvuebpKy/71NU39qy95+fbP/O5x4b/8Og7YthXAvev/9Av/u/9+8hVu+rP5m9fduMtt3zp9oeee/9N69fzh6vu+MPX/nP9zrn/5/qF7n//3+6v13Wl2dPvQ9d/s1FXXm/79x/vf5yDPkl+WH/e3V8/yW6ofy9fP7ke+Mst3Z/67xsOfe5/bjh22V++sO8TX35l9398ae07vnDDkv/+j2st/35lKe29Z6W8Z2Un9//raVft+vHFe++6fP/eO95z+MCd7zt04K73HTyw9j2HX1979f4D6958cf+mza++8uyOzVfe9/SLT13x+OOPvf+Fp5/46I9uvvejP7v/C39+9x3PfPzWh7564Z+t++p/3PXD/7v0X757zy9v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" class="logo" alt="Kalyani Developers Logo" />
      <h1>VISITOR PASS</h1>
      <p>Kalyani Visitor Management System</p>
    </div>

    <div class="content">
      ${data.photoUrl ? `
        <div class="photo-section">
          <img src="${data.photoUrl}" alt="Visitor Photo" class="photo" />
        </div>
      ` : `
        <div class="photo-section">
          <div class="no-photo">${data.visitorName.charAt(0).toUpperCase()}</div>
        </div>
      `}

      <div class="info-section">
        <div class="info-row">
          <span class="label">Name</span>
          <span class="value">${data.visitorName}</span>
        </div>

        <div class="info-row">
          <span class="label">Phone</span>
          <span class="value">${data.visitorPhone}</span>
        </div>

        ${data.company ? `
          <div class="info-row">
            <span class="label">Company</span>
            <span class="value">${data.company}</span>
          </div>
        ` : ''}

        <div class="info-row">
          <span class="label">Host</span>
          <span class="value">${data.hostName}</span>
        </div>

        ${data.tenantName ? `
          <div class="info-row">
            <span class="label">Visiting</span>
            <span class="value">${data.tenantName}</span>
          </div>
        ` : ''}
      </div>

      <div class="validity-section">
        <div class="validity-row">
          <span class="validity-label">Check-In</span>
          <span class="validity-value">${data.checkInTime}</span>
        </div>
        <div class="validity-row">
          <span class="validity-label">Valid Until</span>
          <span class="validity-value">${data.validUntil}</span>
        </div>
      </div>

      <p class="qr-note">Pass ID: ${generatePassId()}</p>
    </div>

    <div class="footer">
      <p class="footer-text">⚠ Please display this pass at all security checkpoints</p>
    </div>
  </div>
</body>
</html>
  `.trim();
}

function generatePassId(): string {
  return `VP-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
}
