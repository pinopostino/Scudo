# Act 2 Research: ATT&CK verification, incidents, defenses

Status: research notes for Scudo Act 2. Budget used: 6 WebSearch, 3 WebFetch.
Items marked **[UNVERIFIED]** were not confirmed by a fetched source in this pass and must be checked on attack.mitre.org before use.

---

## 1. ATT&CK technique verification

### T1621 Multi-Factor Authentication Request Generation
- **ID / name:** T1621, "Multi-Factor Authentication Request Generation" (Enterprise, confirmed by ATT&CK page title).
- **Tactic:** Credential Access (ATT&CK page structure; not re-fetched, treat as high confidence).
- **Description:** Adversaries with valid credentials trigger repeated MFA push/approval requests to the victim until the user accepts one out of fatigue or confusion ("MFA fatigue").
- **Mitigations:**
  - M1036 Account Use Policies (listed on the technique page).
  - M1032 Multi-factor Authentication: ATT&CK's M1032 entry says to move away from simple push or one-click approval prompts toward stronger MFA methods.
- **Detection:** DET0160 (ATT&CK detection strategy).
- **Sources:** https://attack.mitre.org/techniques/T1621/ ; https://attack.mitre.org/mitigations/M1032
- **Kill chain phase:** Exploitation/Actions on objectives is weak. Best fit is **Exploitation** (credential misuse to gain access), with **Installation** no. Use **Exploitation**.

### T1195.002 Compromise Software Supply Chain
- **ID / name:** T1195.002, "Compromise Software Supply Chain"; parent T1195 "Supply Chain Compromise".
- **Tactic:** Initial Access (TA0001).
- **Description:** Attackers tamper with application software before an end user receives it, altering source code, the update or distribution mechanism, or compiled releases.
- **Mitigations (verified):**
  - M1051 Update Software: patch management, and removing unused, unmaintained or vulnerable software.
  - M1016 Vulnerability Scanning: continuous monitoring of vulnerability sources, plus automated and manual code review.
- **Source:** https://attack.mitre.org/techniques/T1195/002/ (fetched)
- **Kill chain phase:** **Delivery** (the trojanized artifact reaches the victim through the normal update channel).

### T1078.004 Valid Accounts: Cloud Accounts
- **ID / name:** T1078.004, "Valid Accounts: Cloud Accounts"; parent T1078.
- **Tactics:** Initial Access (TA0001), Persistence (TA0003), Privilege Escalation (TA0004), Stealth (TA0005).
- **Description:** Adversaries use legitimate cloud accounts, created for users, services or administration, to gain initial access, keep persistence, escalate privileges or evade defenses.
- **Mitigations (verified):**
  - M1036 Account Use Policies: conditional access blocking logins from non-compliant devices or outside defined IP ranges.
  - M1015 Active Directory Configuration: disable legacy authentication without MFA.
  - M1032 Multi-factor Authentication: require MFA for cloud accounts, especially privileged ones.
  - M1027 Password Policies.
  - M1026 Privileged Account Management: review privileged cloud permissions; prefer just-in-time access.
  - M1018 User Account Management.
  - M1017 User Training.
- **Source:** https://attack.mitre.org/techniques/T1078/004/ (fetched)
- **Kill chain phase:** **Exploitation** (use of valid credentials to get in), with persistence/privilege escalation afterwards. Primary phase: **Exploitation**.

### T1530 Data from Cloud Storage
- **ID / name:** T1530, "Data from Cloud Storage".
- **Tactic:** Collection (TA0009). No sub-techniques.
- **Description:** Adversaries access cloud storage objects with stolen or leaked credentials and collect data from them.
- **Mitigations:** **[UNVERIFIED]** The page was not fetched. Expected candidates: M1047 Audit, M1018 User Account Management, M1026 Privileged Account Management. Check before use.
- **Source for description:** https://attack.mitre.org/techniques/T1530/ (search snippet only)
- **Kill chain phase:** **Actions on objectives**.

### T1656 Impersonation
- **ID / name:** T1656, "Impersonation" **[UNVERIFIED]**. The ATT&CK page fetch returned empty content, and the search returned nothing on this ID. Confirm the ID and name on attack.mitre.org before use.
- **Tactic:** **[UNVERIFIED]** Likely Defense Evasion.
- **Description:** **[UNVERIFIED]** Adversaries pose as a trusted identity (person, service or account) to gain access or evade controls.
- **Mitigations:** **[UNVERIFIED]**. Not confirmed.
- **Kill chain phase:** **Delivery** or **Exploitation**, depending on use. Proposed: **Delivery**.

### T1566.002 Phishing: Spearphishing Link
- **ID / name:** T1566.002, "Phishing: Spearphishing Link"; parent T1566 "Phishing".
- **Tactic:** Initial Access (TA0001). **[UNVERIFIED]** tactic from general knowledge.
- **Description:** **[UNVERIFIED]** Targeted emails with a link to a malicious or credential-harvesting site.
- **Mitigations:** **[UNVERIFIED]** Candidates from memory: M1017 User Training, M1021 Restrict Web-Based Content, M1049 Antivirus/Antimalware, M1031 Network Intrusion Prevention. Confirm on attack.mitre.org.
- **Kill chain phase:** **Delivery**.

### T1190 Exploit Public-Facing Application
- **ID / name:** T1190, "Exploit Public-Facing Application". Confirmed as an existing Enterprise technique in the search results (page title not re-fetched in full).
- **Tactic:** Initial Access (TA0001). **[UNVERIFIED]** from general knowledge.
- **Mitigations:** **[UNVERIFIED]** Candidates from memory: M1048 Application Isolation and Sandboxing, M1050 Exploit Protection, M1030 Network Segmentation, M1016 Vulnerability Scanning, M1051 Update Software. Confirm on attack.mitre.org.
- **Kill chain phase:** **Exploitation**.

---

## 2. Incidents

### SolarWinds Orion / SUNBURST (2020)
- **Date:** Trojanized updates distributed March to June 2020; discovered and disclosed December 2020. Source: https://www.bleepingcomputer.com/news/security/the-solarwinds-cyberattack-the-hack-the-victims-and-what-we-know/
- **Victims:** SolarWinds said the tampered updates went to about 33,000 of its roughly 300,000 customers. Source: same BleepingComputer URL.
- **Attribution:** Mandiant merged UNC2452 into APT29 in April 2022, citing its firsthand evidence. https://cloud.google.com/blog/topics/threat-intelligence/unc2452-merged-into-apt29 . The US and UK attributed the operation to Russia's SVR in April 2021. Attribution is contested in part: DomainTools argues the SVR link rests on media leaks rather than public documentation, and Kaspersky pointed toward Turla (FSB). Source: https://domaintools.com/blog (DomainTools "devil's in the details" post, via search).
- **Initial access:** The attackers reached the Orion build system and inserted a backdoor into the legitimate SolarWinds.Orion.Core.BusinessLayer.dll, which was then signed and shipped through the update channel. How the attackers first entered the SolarWinds environment is **not confirmed** in these sources.
- **Key techniques:** T1195.002 (compromised build/update); the signed DLL shows that a valid signature did not guarantee integrity.
- **Impact:** Widespread espionage across government and private targets; exact compromise counts are disputed and not sourced here.
- **Main lesson:** Code signing and update verification are not enough when the build pipeline itself is compromised. Build-integrity controls and SBOM-level visibility are needed.
- **Sources:** https://attack.mitre.org/groups/G0016/ ; https://cloud.google.com/blog/topics/threat-intelligence/evasive-attacker-leverages-solarwinds-supply-chain-compromises-with-sunburst-backdoor

### Kaseya VSA / REvil (July 2021)
- **Date:** US Independence Day weekend, around 2 to 3 July 2021. Sources: https://www.sophos.com/en-us/blog/independence-day-revil-uses-supply-chain-exploit-to-attack-hundreds-of-businesses ; https://www.npr.org/2021/07/03/1012849198/ransomware-cyber-attack-revil-attack-huntress-labs
- **Victims:** Estimates vary a lot. Kaseya said fewer than 60 direct customers were affected and fewer than 1,500 downstream businesses. Huntress later estimated 50 to 60 MSPs and 1,500 to 2,000 downstream customers. Check Point said at least 1,000 businesses in at least 17 countries. Source: https://www.huntress.com/blog/a-recap-of-events-and-lessons-learned-during-the-kaseya-vsa-supply-chain-attack ; https://blog.checkpoint.com/security/russian-speaking-group-strikes-on-us-independence-weekend-hitting-several-organizations-with-ransomware-demands-in-the-biggest-supply-chain-attack-since-sunburst/
- **Attribution:** REvil (ransomware group), as reported by security researchers and the press. The attribution is not disputed in these sources.
- **Initial access:** Exploitation of the VSA on-premises management server. The attack used a zero-day flaw, CVE-2021-30116, according to a researcher quoted by TechRepublic. Source: https://www.techrepublic.com/fr/article/kaseya-supply-chain-attack-impacts-more-than-1000-companies/
- **Key techniques:** T1190 (exploit the public-facing server); then the VSA management channel was used to push ransomware to downstream MSP customers (T1195.002-style supply chain abuse; sub-technique choice to confirm).
- **Impact:** Ransom demand reported at $70M (Dark Reading headline, https://www.darkreading.com/attacks-breaches/cyberattack-on-kaseya-nets-more-than-1000-victims-$70m-ransom-demand/d/d-id/1341476). Treat as demand, not payment.
- **Main lesson:** A single management tool with broad reach can turn one flaw into mass ransomware. Limit management-plane exposure and keep backups offline or immutable.
- **Sources:** https://www.huntress.com/blog/the-hunt-to-find-origins-of-kaseyas-vsa-mass-ransomware-incident ; sources above.

### MOVEit Transfer CVE-2023-34362 / Cl0p (2023)
- **Date:** Exploitation from about 27 May 2023. Progress Software issued the advisory and patch on 31 May 2023, rated 9.8 out of 10. Source: https://www.techtarget.com/cybersecurity/news/366553304/Clop-MoveIt-Transfer-attacks-affect-over-2000-organizations
- **Victims:** Emsisoft's count, as reported by TechTarget, was 2,095 organizations and about 62 million individuals. TechTarget says these are estimates, since the figures come from the extortion group's own leak posts. About 1,690 of 2,098 known victims were hit through third parties. Source: https://www.techtarget.com/cybersecurity/news/366553304/Clop-MoveIt-Transfer-attacks-affect-over-2000-organizations ; https://emsisoft.com/en/blog/44123/unpacking-the-moveit-breach-statistics-and-analysis/
- **Attribution:** Cl0p (extortion group), by public reporting and the group's own leak posts. Not disputed in these sources.
- **Initial access:** Unauthenticated SQL injection in the internet-facing MOVEit Transfer web app (CVE-2023-34362, zero-day at the time). Fox-IT counted about 2,500 internet-reachable appliances. Source: same TechTarget URL.
- **Key techniques:** T1190; data collection and exfiltration from file-transfer storage (T1530-like behavior, sub-technique to confirm).
- **Impact:** See victim figures above (approximate).
- **Main lesson:** A third-party file-transfer product can expose thousands of downstream organizations at once. Patch fast, monitor internet-facing appliances, and inventory third-party exposure.
- **Sources:** https://www.helpnetsecurity.com/2023/09/26/moveit-victim-number/ ; https://www.theregister.com/2023/07/20/moveit_victim_count/

### Uber breach (September 2022)
- **Date:** Around 15 September 2022. Sources: https://techcrunch.com/2022/09/19/how-to-fix-another-uber-breach ; https://www.darkreading.com/cyberattacks-data-breaches/uber-breach-external-contractor-mfa-bombing-attack
- **Victims:** Uber internal systems and Slack; Uber said there was no evidence of access to production systems behind customer-facing apps and no unauthorized code changes.
- **Attribution:** Uber said the intruder was affiliated with the Lapsus$ group. Some reporting identified an 18-year-old under the handle "Tea Pot", who also claimed the Rockstar Games breach. Some reporting disputes a lone-teen view. Source: https://thehackernews.com/2022/09/uber-blames-lapsus-hacking-group-for.html
- **Initial access:** A contractor's stolen Uber credentials (possibly from infostealer malware, such as RedLine, or dark-web markets), then repeated MFA push prompts until the contractor accepted one. The attacker said a fake IT staffer told the contractor to accept it. Source: https://www.darkreading.com/cyberattacks-data-breaches/uber-breach-external-contractor-mfa-bombing-attack
- **Key techniques:** T1621 (MFA request generation); social engineering of the user; an admin credential found in a PowerShell script, used for lateral movement.
- **Impact:** Internal tools (including Slack) accessed; some internal tools taken down briefly. Numbers not sourced.
- **Main lesson:** Push-approval MFA without number matching can be defeated by fatigue. Use number matching or phishing-resistant MFA, and keep secrets out of scripts. Reportedly Uber lacked number matching at the time of the breach (see the Dark Reading source above).

---

## 3. Defenses (one line each)

- **Number matching / phishing-resistant MFA (FIDO2) vs T1621:** The Uber breach was reported to succeed through push fatigue without number matching (https://www.darkreading.com/cyberattacks-data-breaches/uber-breach-external-contractor-mfa-bombing-attack); ATT&CK M1032 recommends replacing one-click push prompts (https://attack.mitre.org/mitigations/M1032).
- **SBOM + code signing / build integrity vs T1195.002:** SolarWinds shipped a validly signed DLL with a backdoor inserted in the build system, so signing alone did not stop it (https://attack.mitre.org/techniques/T1195/002/ ; https://www.bleepingcomputer.com/news/security/the-solarwinds-cyberattack-the-hack-the-victims-and-what-we-know/).
- **WAF + virtual patching vs T1190:** Kaseya (zero-day CVE-2021-30116) and MOVEit (zero-day CVE-2023-34362, SQL injection) were exploited before patches, so a virtual patch at the edge could block the exploit while the patch is applied (sources above).
- **CASB / CSPM vs T1078.004 and T1530:** ATT&CK's T1078.004 mitigations are conditional access, MFA on cloud accounts and privileged-permission review (https://attack.mitre.org/techniques/T1078/004/); CASB and CSPM provide monitoring and policy enforcement for these controls. The CASB/CSPM link to T1530 is **[UNVERIFIED]**.
- **Honeytokens / canary credentials (detection):** **[UNVERIFIED]**. No source was retrieved in this pass. Proposed: a decoy credential in a script or storage bucket would trigger an alert if an attacker used it, which fits the Uber pattern of credentials found in scripts.
- **Immutable backups vs ransomware impact (T1486):** **[UNVERIFIED]** for the link to REvil or Cl0p. The Kaseya attack was a ransomware event at scale (source above), so immutable backups are the standard recovery control, but no source was fetched for this line.

---

## Open items before use in the game
1. Confirm T1656 ID, name, tactic and mitigations on attack.mitre.org (fetch returned empty).
2. Confirm T1530, T1566.002, T1190 mitigation IDs and T1566.002/T1190 tactics (not fetched).
3. Find a source for SolarWinds initial access (how attackers first entered the network).
4. Find sources for honeytokens and immutable-backup claims.

---

## Verification results during the Act II build (3 WebFetch calls)
- **T1656 Impersonation:** the fetch of https://attack.mitre.org/techniques/T1656/ returned an empty page again. **Not used.** The deepfake-voice card uses **T1566.004 Phishing: Spearphishing Voice**, verified on https://attack.mitre.org/techniques/T1566/004/ (Initial Access, active, version 1.2, phone calls that impersonate a trusted party).
- **T1072 Software Deployment Tools:** verified on https://attack.mitre.org/techniques/T1072/ (Execution and Lateral Movement, active, no sub-techniques). Used for the Kaseya-style "abused management console" card. ATT&CK does not list REvil/Kaseya under this id in the pages fetched; the game uses it as a fitting technique, not as a claim about the incident.
- **T1195.002** already exists in the game as `supply`, so it was not added again; SolarWinds reuses it.
- Still **unverified** and kept general in the game text: CASB/CSPM and honeytoken links to T1530/T1078.004 (the cards say "segnala" and "esca", and their limits are stated in `lim`), tactics of T1566.002.
