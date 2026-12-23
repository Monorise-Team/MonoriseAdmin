# MonoriseAdmin

Panel operatorów Monorise (`admin.monorise.studio`): firmy, dostęp serwisowy za zgodą Ownera, dostęp awaryjny i reset MFA Ownera ([ADR-0119](https://github.com/Monorise-Team/MonoriseDocumentation/blob/main/adr/ADR-0119-support-access-grants.md)). Panel nie ma własnej bazy ani danych z produktów: wszystko robi przez wejście administracyjne MonoriseCore, a operator loguje się tylko kluczem dostępu ([ADR-0025](https://github.com/Monorise-Team/MonoriseDocumentation/blob/main/adr/ADR-0025-operator-authentication.md)).
