package com.yatrio.communication.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender mailSender;
    private final String smtpHost;
    private final String fromAddress;

    public EmailService(
        @Autowired(required = false) JavaMailSender mailSender,
        @Value("${spring.mail.host:}") String smtpHost,
        @Value("${yatrio.mail.from:no-reply@yatrio.in}") String fromAddress
    ) {
        this.mailSender = mailSender;
        this.smtpHost = smtpHost;
        this.fromAddress = fromAddress;
    }

    // Skips delivery cleanly when SMTP_HOST is not configured.
    public boolean sendNotificationEmail(String to, String subject, String body) {
        if (to == null || to.isBlank() || smtpHost == null || smtpHost.isBlank() || mailSender == null) {
            log.info("Email delivery skipped (SMTP not configured) for subject='{}'", subject);
            return false;
        }
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom(fromAddress);
            msg.setTo(to.trim());
            msg.setSubject(subject);
            msg.setText(body);
            mailSender.send(msg);
            return true;
        } catch (Exception ex) {
            log.warn("Could not send email to {}: {}", to, ex.getMessage());
            return false;
        }
    }
}
