UPDATE `accountLicenses`
SET `publicationLimit` = 1,
    `seatLimit` = 1
WHERE `plan` = 'free';
