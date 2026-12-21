# Public Wi-Fi Security Scanner & Intrusion Detection System

The **Public Wi-Fi Security Scanner & Intrusion Detection System** is a Final Year Project (FYP) developed as part of the requirements for completing my Bachelor of Computer Science (Computer Networks and Security) with Honours degree.

This project aims to enhance the security of individuals, particularly students and working professionals, who frequently rely on public Wi-Fi networks to perform their daily tasks, access work-related resources, or complete academic assignments.

Public Wi-Fi networks can expose users to various cybersecurity threats, particularly **Evil Twin attacks** and **Deauthentication attacks**, which can compromise network security and disrupt connectivity.

To address these risks, this project focuses on developing a security monitoring solution that scans public Wi-Fi environments, detects potential wireless network threats, and provides security alerts to help users identify suspicious activities. It also incorporates protective features such as automatic disconnection and MAC/IP address blocking to help mitigate potential threats.


**Project Hardware and Software Requirements**
<img width="746" height="282" alt="image" src="https://github.com/user-attachments/assets/f8214efd-a289-4000-bb22-a0d2ff287007" />
<img width="746" height="597" alt="image" src="https://github.com/user-attachments/assets/05118ed9-4524-430c-9b00-74e87bea179d" />
<img width="745" height="192" alt="image" src="https://github.com/user-attachments/assets/bb9626e4-78df-42d9-b1fc-b734ef2c1c0e" />



**User Manual**

For User

 <img width="922" height="421" alt="image" src="https://github.com/user-attachments/assets/ad22a3f2-91c3-461c-b8ab-723e5eb0c9d0" />

Figure 1.1	Login page

1.	User and Admin need to create an account first. There are two options: either create using email or use Google Sign Up.

2.	After the user or admin create account, log in to the account with email and password or use Google Sign In. 



<img width="918" height="381" alt="image" src="https://github.com/user-attachments/assets/0bd0acda-c632-4e90-adf0-90bb0aa194ae" />

Figure 1.2	Services page

3.	After the user logs in, the first page that would display is the Services page. Within this page, there are three main functions to choose from: Wi-Fi Scanner, MAC/IP Address Blocker, and Verified Wi-Fi List.



<img width="918" height="369" alt="image" src="https://github.com/user-attachments/assets/0eb2461c-ab5d-41d9-8194-37e67feff5b4" />

Figure 1.3	Scanner page

4.	If users choose Wi-Fi Scanner, the system will redirect users to the Scanner page. Users just need to click on the Scan Now button to start the scanning process. The process took about 10 seconds to scan the nearby networks. 



<img width="918" height="383" alt="image" src="https://github.com/user-attachments/assets/fa6477c1-e5f0-4adc-aa5e-4caf7f14bb6b" />

Figure 1.4	Scan Result page

5.	After the scan process is completed, the Scan Result page will automatically display.



<img width="918" height="381" alt="image" src="https://github.com/user-attachments/assets/d9629f3c-6e32-4119-a845-5a9d30405a83" />

Figure 1.5	Official Wi-Fi Directory page

6.	If user chooses Verified Wi-Fi List, the system will redirect users to the Official Wi-Fi Directory. This page will show a list of verified public networks that have been detected by the system. 



<img width="918" height="379" alt="image" src="https://github.com/user-attachments/assets/aac3dd98-df26-48ca-8685-9a343d47a473" />

Figure 1.6	Blocked Devices Registry page

7.	If user chooses MAC/IP Blocker, the system will redirect to the Blocked Devices Registry page. Within this page, the user can block any suspicious Wi-Fi network from attacking their devices.


<img width="918" height="380" alt="image" src="https://github.com/user-attachments/assets/fc084c7c-aef2-4bc6-8cd1-6421ab271805" />

Figure 1.7	Threat Logs page

8.	The Threat Logs page can be found at the Logs tab on the navbar. This page shows a list of possible detected threats. User can click on th Review button, then it will redirect users back to Blocked Devices registry.

9.	User can click on the Start Protection button to start the scanning background for threat detection.


For Admin


<img width="895" height="375" alt="image" src="https://github.com/user-attachments/assets/921eb614-1325-4d4c-b476-f0c88d841249" />

Figure 1.8	Admin Dashboard

1.	After the admin logs in, they will be redirected to the dashboard first. Here, they can view several pieces of information regarding the system.



<img width="895" height="374" alt="image" src="https://github.com/user-attachments/assets/05de6f4b-8365-4a76-addd-885b1ef9194b" />

Figure 1.9	Wi-Fi Management Page

2.	When the admin clicks on the “MANAGE” tab, it will redirect them to the Wi-Fi Management page. Within this page, the admin can verify the Wi-Fi entries that were detected from users' devices by clicking on the buttons on the action column.

 

<img width="895" height="363" alt="image" src="https://github.com/user-attachments/assets/aab6968b-cbb3-4638-9ce3-198db83bbeae" />

Figure 1.10	Threat Analysis page

3.	When the admin clicks on the “ANALYSIS” tab, it will redirect them to the Threat Analysis page. Within this page, the admin can analyze the threats detected from the users’ devices. To review and evaluate the threats, the admin can simply click on the dropdown options in the action column to classify them as false positives or vice versa.
 


<img width="895" height="356" alt="image" src="https://github.com/user-attachments/assets/0c5382b6-f382-42af-a590-14b2b2e0ee10" />

Figure 1.11	System Logs page


4.	If the admin wants to view all the activities within the system, they can go to the “LOGS” tab, and a table of system logs will appear to show them all the details of admin actions within the system.


**Things that need to address**


In the eyes of the user, the system works well in its planned functions. Users can see the available Wi-Fi networks, see those networks as either safe or suspicious, and see the detected attacks that are blocked by the system. Its testing results prove that the system can identify and react to predetermined network threats. Equally, on the administrative side, the system enables administrators to monitor, control, and analyze Wi-Fi entries and identified threats using the interface provided. These results suggest that the system objectives have been met at a superficial level.

Nevertheless, there is a more technical analysis of the system that would demonstrate that it is only partially successful in meeting the intended goals when analyzed from the system design and developer perspective. Though the system works properly according to the predefined cases, the reliability and the accuracy of the system is limited by a number of limitations of the backend logic and design choices. Among those concerns is the appearance of false positives during threat detection when some networks have been tags as dangerous when they are not illegitimate. When this happens, the users cannot have these networks overridden or unblocked, and this aspect might have adverse effects on usability and user confidence to the system.

Additionally, on administrative levels, there is an absence of adequate analytical indicators that could enable effective decision-making. Although administrators may see the identified threats and network entries, the system lacks sufficient contextual information, confidence levels, and behavioral indicators to tell whether a threat is real or a false alarm. This weakness minimizes the usefulness of threat analysis and emphasizes the need to implement more sophisticated appraisal systems.

Comprehensively, although the system passes functional testing and meets the minimum requirement of the project objectives, the identification of logic limitations shows that the objectives are partially achieved based on the accuracy, flexibility, and depth of analysis provided. Those results imply that the improvements are necessary to improve the stability, usability, and effectiveness of a system, especially in the areas of its backend and detection logic.


**Suggestions for Future Improvement**


The future system improvements should include machine learning-based network analysis and auditing features, which will allow the system to gain knowledge based on data processing and build superior detection performance over
time. To protect users under different conditions of public Wi-Fi networks, the system needs a better security scanner and intrusion detection tools that will identify more types of threats. On the implementation side, the system is supposed to be designed as a desktop application instead of a web application. The reason is that the backend components need to be given root-level operating system privileges, in order to carry out low-level network scanning and monitoring of the system. However, browser sandboxing limits web applications and prevents them from communicating with the operating system and system-level network interfaces of the user, since they can only communicate within the internet environment. Presently, the back-end code is tailored to run on Linux-based operating systems because the code relies on OS-level permissions and network utilities. Consequently, the system is incompatible with other operating systems like Windows and macOS. Thus, future enhancements must involve the creation of alternative backends that can be used to facilitate cross-platform compatibility, where the system can be used on various operating systems. Likewise, the system remains restricted to laptop and desktop users at the present moment because the scanning feature needs root or administrative access to the operating system. The current web application only permits users to see scan results created by a laptop device. To increase usability, future efforts should be directed at creating backend implementations that work with mobile platforms, such as Android and iOS, allowing users to do a network scan directly on their own mobile platforms, where practical.


















