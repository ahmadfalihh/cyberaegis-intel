export async function getAbuseEmailFromRDAP(domain: string): Promise<string | null> {
  const rdapUrl = `https://rdap.verisign.com/com/v1/domain/${domain}`;
  
  try {
    const response = await fetch(rdapUrl, {
      headers: { 'Accept': 'application/rdap+json' }
    });
    
    if (!response.ok) return null;
    
    const data: any = await response.json();
    
    // Ekstraksi email abuse (bervariasi tergantung format registrar, namun umumnya ada di vcardArray entity "abuse")
    if (data.entities) {
      for (const entity of data.entities) {
        if (entity.roles && entity.roles.includes('abuse')) {
          if (entity.vcardArray && entity.vcardArray[1]) {
            for (const prop of entity.vcardArray[1]) {
              if (prop[0] === 'email') {
                return prop[3]; // format JCard string
              }
            }
          }
        }
      }
    }
    return null;
  } catch (err) {
    console.error(`RDAP lookup failed for ${domain}:`, err);
    return null;
  }
}

export async function queueTakedownEmail(
  domain: string,
  url: string,
  emailQueue: Queue
) {
  const abuseEmail = await getAbuseEmailFromRDAP(domain);
  
  if (abuseEmail) {
    await emailQueue.send({
      to: abuseEmail,
      subject: `Urgent: Abuse Report for ${domain}`,
      body: `Hello,\nWe are reporting malicious activities (Phishing/Gambling) originating from a URL hosted on your platform: ${url}.\nPlease take immediate action.\n\nCyberAegis Automated System`,
      target_domain: domain
    });
    console.log(`Takedown email request queued for ${domain} (${abuseEmail})`);
    return true;
  } else {
    console.log(`No abuse email found for ${domain}`);
    return false;
  }
}
