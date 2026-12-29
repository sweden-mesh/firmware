// The FAQ page's questions and answers, one table per language with the same ids in the same order
// (tools/test_faq.mjs checks it). Answers may hold HTML. Facts and their sources: the firmware's docs
// on fork/observer and fork/core; "lou-21" marks what the lou-21 release brings.
globalThis.FAQ = {
 "en": [
  {
   "h": "Getting started",
   "items": [
    {
     "id": "gs-1",
     "q": "What is lou firmware?",
     "a": "It is MeshCore repeater firmware from sweden-mesh with two additions: repeaters that answer <code>test</code> so the mesh can measure itself, and remote control with signed commands. It is built both on stock MeshCore and on agessaman's Observer firmware. It is not the official MeshCore firmware."
    },
    {
     "id": "gs-2",
     "q": "I am new to MeshCore. Should I start with lou?",
     "a": "Probably not. Start with the standard firmware from the official MeshCore flasher. If you only want the node to report to MQTT, take agessaman's Observer firmware. lou is for those who want auto-reply on the county's test channel or remote control, with or without the Observer's MQTT reporting."
    },
    {
     "id": "gs-3a",
     "q": "Do I need a special companion firmware for lou repeaters?",
     "a": "No. Your usual companion works with lou repeaters exactly as with any other MeshCore repeater, whether it runs the official MeshCore firmware or another one. Everything lou adds happens in the repeater, and the app sees an ordinary repeater."
    },
    {
     "id": "gs-3",
     "q": "Is there lou firmware for companions?",
     "a": "Yes, from lou-22: a lou companion for 90 boards, Bluetooth and USB in one file, with auto-scope. Choose Companion on this page. Every app works with it, as it speaks the stock companion protocol. lou has no files for room servers or sensors. LilyGo T-Lora V2.1-1.6, Station G2 and Station G3 get no lou companion, as it does not fit; keep stock MeshCore there."
    },
    {
     "id": "gs-4",
     "q": "Does my phone app work with lou repeaters?",
     "a": "Yes. A lou repeater is a MeshCore repeater, so the app logs in to it and administers it as any other. For auto-reply you only add a hashtag channel such as <code>#test-se-jkp</code> and send <code>test</code>: the channel's encryption key is derived from its name, so no password has to be shared."
    },
    {
     "id": "gs-5",
     "q": "Is everything switched on after flashing?",
     "a": "No. Each feature is off until the owner turns it on: <code>set autoreply on</code> for auto-reply, and a command key (see Remote control) plus <code>set cmd on</code> for remote control. A file that holds both keeps the one you did not choose off."
    },
    {
     "id": "gs-6",
     "q": "Where do I type the commands?",
     "a": "In the node's console over USB (115200 baud), for example under Console in MeshCore's web flasher. Send one command at a time and wait for the answer. You can also log in as admin from the MeshCore app and use its command line over the mesh."
    },
    {
     "id": "gs-7",
     "q": "Does the page set the node up for me?",
     "a": "After you pick a file it shows the console commands for the features you chose, for example the county, Wi-Fi and map code. What you type there stays in your browser and is not saved."
    }
   ]
  },
  {
   "h": "Hardware and images",
   "items": [
    {
     "id": "hw-1",
     "q": "What do <code>ar</code>, <code>rc</code> and <code>arrc</code> mean?",
     "a": "<code>ar</code> is auto-reply, <code>rc</code> is remote control and <code>arrc</code> is both. From lou-22 there is also <code>as</code>, auto-scope, and every board gets one file with all three, <code>asarrc</code>, each part off until you switch it on; the four smallest boards (RAK3x72, Tiny Relay, Wio-E5, Wio-E5 mini) get <code>asar</code> and <code>asrc</code>, since all three do not fit. The code is in the file name and in what <code>ver</code> prints, for example <code>esp32s3-v1.19.0-lou-22-asarrc-&lt;hash&gt;</code>."
    },
    {
     "id": "hw-9",
     "q": "Can I have lou without auto-reply, remote control and auto-scope?",
     "a": "Yes, from lou-25: untick all three on this page. The file, <code>base</code>, is MeshCore or the Observer with lou's corrections and battery protection; MeshCore also gets lou's radio watchdog, the Observer has its own. On nRF52 boards it also protects the settings during a power cut, and the Observer file updates itself over Wi-Fi with signed updates. If you want one of the three later, flash a file that has it as an update: the settings stay. On an Observer with Wi-Fi you can type <code>ota switch full</code> instead (and <code>ota switch base</code> to go back); auto-reply and remote control are then off until you switch them on. After flashing, a feature you have not used before is off until you switch it on; one you have used comes back as you left it."
    },
    {
     "id": "hw-2",
     "q": "Which image is right for my board?",
     "a": "Let the picker choose: node type, your hardware, base firmware, features, and update or new install give one file. Once you have chosen a board, it offers only what that board has. A board with Wi-Fi can become an Observer node, and any supported board can become a node without Wi-Fi."
    },
    {
     "id": "hw-3",
     "q": "What is the difference between an Observer node and a node without Wi-Fi (core)?",
     "a": "An Observer node has Wi-Fi, reports to MQTT and updates itself over Wi-Fi. The Observer file exists for 33 ESP32 boards. A node without Wi-Fi runs a core file: plain MeshCore with our features, for 93 boards (ESP32, nRF52, RP2040, STM32). It has neither Wi-Fi nor MQTT and is updated over USB or Bluetooth."
    },
    {
     "id": "hw-4",
     "q": "Why is there only one Observer image per board?",
     "a": "(lou-21) From lou-21 an Observer board gets one image, <code>arrc</code>, with each feature off until a setting turns it on. A node on an older <code>ar</code> or <code>rc</code> image updates to it, and the feature it did not have starts switched off."
    },
    {
     "id": "hw-5",
     "q": "My board has Wi-Fi, but I do not want Wi-Fi on a solar site. Can I use a file without Wi-Fi?",
     "a": "Yes. The core images include ESP32 boards built as plain repeaters, without Wi-Fi or MQTT. Remote control then works over the mesh only, and RX power saving is available."
    },
    {
     "id": "hw-6",
     "q": "Is there an <code>arrc</code> file for every board?",
     "a": "Almost. The Wio-E5 mini has no <code>arrc</code> image because it does not fit the flash; its <code>ar</code> and <code>rc</code> images exist. The <code>arrc</code> images for RAK3x72, Tiny Relay and Wio-E5 leave out upkeep for the same reason."
    },
    {
     "id": "hw-7",
     "q": "Which file format does my board use?",
     "a": "ESP32: a <code>.bin</code>, written at <code>0x10000</code> to update or as the merged file at <code>0x0</code> for a new install. nRF52: a <code>.uf2</code> over USB, or a <code>.zip</code> DFU package over Bluetooth. RP2040: a <code>.uf2</code>. STM32: a <code>.hex</code>, written with STM32CubeProgrammer."
    },
    {
     "id": "hw-8",
     "q": "Is there a room-server or sensor image?",
     "a": "No. lou builds repeaters only."
    }
   ]
  },
  {
   "h": "Original MeshCore features",
   "items": [
    {
     "id": "mc-1",
     "q": "Is it still an ordinary MeshCore repeater?",
     "a": "Yes. Our code sits in files of its own and is called from a few hooks in the repeater. A few upkeep rules are on by default and differ from stock: forwarding stops on a low battery, the node's own flood advert goes out at a random time up to 60 minutes after it is due, and in images without Wi-Fi a watchdog resets a silent radio."
    },
    {
     "id": "mc-2",
     "q": "Does it support regions and scopes?",
     "a": "Yes, MeshCore's own region commands: <code>region put &lt;name&gt;</code>, <code>region home &lt;name&gt;</code>, <code>region default &lt;name&gt;</code>, <code>region allowf</code>, <code>region denyf</code> and <code>region save</code>. Hop limits are <code>flood.max</code>, <code>flood.max.unscoped</code> and <code>flood.max.advert</code>."
    },
    {
     "id": "mc-3",
     "q": "Can I change regions remotely?",
     "a": "Yes. Remote control admits the whole region map, so a region change is one signed command per node. Take care with <code>region denyf *</code> and <code>region remove</code>: they can cut a repeater out of its own area, and the node does not second-guess a signed command."
    },
    {
     "id": "mc-4",
     "q": "How do I see the node's neighbours?",
     "a": "<code>neighbors</code> lists the most recent ones (8 at most), <code>discover.neighbors</code> asks for zero-hop neighbours, and <code>neighbor.remove &lt;start of the node's public key&gt;</code> removes one."
    },
    {
     "id": "mc-5",
     "q": "How often does the repeater advert?",
     "a": "The flood advert follows <code>set flood.advert.interval &lt;hours&gt;</code> (3-168, 47 by default on a repeater). The zero-hop advert follows <code>set advert.interval &lt;minutes&gt;</code> (60-240, or 0 for off). <code>advert</code> and <code>advert.zerohop</code> send one now."
    },
    {
     "id": "mc-6",
     "q": "What are the admin and guest passwords?",
     "a": "The admin password is <code>password</code> until you change it with <code>password &lt;new&gt;</code>. The guest password is empty on a repeater until you set it with <code>set guest.password &lt;password&gt;</code>. In lou, a sender that gives a wrong password 5 times is not answered for 10 minutes."
    },
    {
     "id": "mc-7",
     "q": "Can I administer it remotely from the MeshCore app?",
     "a": "Yes, as any MeshCore repeater: log in with the admin password and use the command line. One difference on ESP32: <code>start ota</code> and the Wi-Fi setup access point answer only on the serial console, since they open the board to anyone in range. On nRF52 a remote admin can still start Bluetooth DFU with <code>start ota</code>."
    },
    {
     "id": "mc-8",
     "q": "How do I set the radio?",
     "a": "<code>set radio &lt;freq&gt;,&lt;bw&gt;,&lt;sf&gt;,&lt;cr&gt;</code> with commas and no spaces, and <code>set tx &lt;dBm&gt;</code>; a radio change applies at the next reboot. Radio settings cannot be changed over remote control: a wrong value would take the node off the mesh with no remote way back."
    },
    {
     "id": "mc-9",
     "q": "Does it read sensors and battery?",
     "a": "Yes, where the board has them: <code>sensor list</code> and <code>sensor get &lt;name&gt;</code> on the console, and GPS commands on boards built with GPS. Over remote control, <code>get sensors</code> returns battery, MCU temperature and sensor values on one line, without the position."
    },
    {
     "id": "mc-10",
     "q": "Can the node listen without repeating?",
     "a": "Yes: <code>set repeat off</code>. It cannot be sent over remote control, so a leaked command key cannot silence a region."
    },
    {
     "id": "mc-11",
     "q": "Can I keep the node's identity when I reflash?",
     "a": "Yes. Before you flash, run <code>get prv.key</code> on the serial console and keep the value safe. After a new install, <code>set prv.key &lt;hex&gt;</code> and <code>reboot</code> bring the same identity back. A new identity is a new node to the mesh, its maps and its contacts."
    },
    {
     "id": "mc-12",
     "q": "What about bridges?",
     "a": "MeshCore's bridge setting <code>bridge.enabled</code> is there. On an Observer node the bridge is the MQTT uplink, chosen per direction with <code>mqtt.rx</code> and <code>mqtt.tx</code>."
    }
   ]
  },
  {
   "h": "Observer features",
   "items": [
    {
     "id": "ob-1",
     "q": "Can I run it as an observer?",
     "a": "Yes. A board with Wi-Fi becomes an Observer node with the Observer file. Set <code>set wifi.ssid &lt;name&gt;</code>, <code>set wifi.pwd &lt;password&gt;</code>, <code>set mqtt.iata &lt;IATA&gt;</code> and <code>set mqtt1.preset meshat.se</code>, then <code>reboot</code>. The node then sends what it hears to the Swedish map."
    },
    {
     "id": "ob-2",
     "q": "What is the map code (IATA)?",
     "a": "The airport code for your area, the one the nodes near you use on meshat.se, for example <code>JKG</code>. Every preset except <code>meshrank</code> puts it in the topic, so it must be set."
    },
    {
     "id": "ob-3",
     "q": "Can it report to more than one broker?",
     "a": "Yes. There are six slots, each holding a preset (<code>meshat.se</code>, <code>analyzer-eu</code>, <code>meshmapper</code> and many more), <code>custom</code> or <code>none</code>. A board without PSRAM runs at most two TLS slots at once."
    },
    {
     "id": "ob-4",
     "q": "What does the Observer send?",
     "a": "Status, the packets it hears with RF data, and on boards built for it a list of zero-hop neighbours, under <code>meshcore/&lt;IATA&gt;/&lt;the node's public key&gt;/</code>. Raw packets are off by default (<code>set mqtt.raw on</code>)."
    },
    {
     "id": "ob-5",
     "q": "Can I choose which packet types a broker gets?",
     "a": "Yes, per slot: <code>set mqtt1.filter txt_msg,advert</code>, <code>set mqtt1.filter none</code> for status only, or a bare <code>set mqtt1.filter</code> for all. This changes only what is published, not what the node forwards."
    },
    {
     "id": "ob-6",
     "q": "Is there a web page for the settings?",
     "a": "Yes. <code>start webconfig</code> serves a configuration page on the node's LAN address, behind the admin password, for Wi-Fi, radio, MQTT slots and filters. In lou the open setup access point starts only from the serial console."
    },
    {
     "id": "ob-7",
     "q": "Can the node warn me when Wi-Fi or the broker is down?",
     "a": "Yes, with fault alerts: a line on a LoRa group channel, sent over the mesh because MQTT is what failed. <code>set alert.hashtag &lt;name&gt;</code>, <code>alert test</code>, then <code>set alert on</code>. It refuses the Public channel, <code>#test</code> and <code>#bot</code>."
    },
    {
     "id": "ob-8",
     "q": "Can I monitor it with SNMP?",
     "a": "Yes, a read-only SNMP v2c agent, off by default: <code>set snmp on</code> and a reboot."
    },
    {
     "id": "ob-9",
     "q": "Does a lou Observer update from observer.gessaman.com?",
     "a": "No. A node only takes updates from the channel it was flashed from, and for lou that is the sweden-mesh releases on GitHub. To move to agessaman's Observer, flash it by cable."
    },
    {
     "id": "ob-10",
     "q": "My MQTT slot says <code>refused: clock?</code>. What is wrong?",
     "a": "(lou-21) The broker refused the login token while no time server had confirmed the node's clock. The node retries the time sync by itself. If it stays, check that the network lets NTP through, or set the clock on the console with <code>time &lt;epoch&gt;</code>."
    },
    {
     "id": "ob-11",
     "q": "Does the Observer have its own radio watchdog?",
     "a": "Yes: <code>set radio.watchdog &lt;0-120&gt;</code> (minutes, 5 by default, 0 for off) restarts receive mode when the radio has reported nothing for that long. On a mesh that is quiet for long stretches, raise it or set 0."
    }
   ]
  },
  {
   "h": "EasySkyMesh and power saving",
   "items": [
    {
     "id": "ps-1",
     "q": "Does it have a power-saving mode?",
     "a": "Two. MeshCore's own <code>powersaving on</code> lets the processor sleep between events. Nodes without Wi-Fi also have RX power saving from IoTThinks' PowerSaving 18 (EasySkyMesh), which lets the radio sleep between short listening windows: <code>set radio.rxps balanced</code>. Both are off by default, and both are needed for the full saving."
    },
    {
     "id": "ps-2",
     "q": "How much does RX power saving save?",
     "a": "IoTThinks measured a RAK4631 at 0.9 to 6.0 mA with it, against 6.0 mA with the processor sleep alone."
    },
    {
     "id": "ps-3",
     "q": "Which boards and radios have it?",
     "a": "Nodes without Wi-Fi with an SX1262 or LR1110 radio. Other radios answer <code>supported=no</code> and keep listening all the time. Observer nodes do not have it, because Wi-Fi draws far more than the radio, and nor do the STM32 boards (RAK3172, Wio-E5)."
    },
    {
     "id": "ps-4",
     "q": "Which level should I choose?",
     "a": "<code>balanced</code> (level 6) is a middle choice, <code>conservative</code> listens more and <code>max</code> less. <code>overdrive</code> and <code>riskyWorkingMax</code> run outside the datasheet's timing, and <code>riskyWorkingMax</code> drops about 2 % of packets by design. <code>get radio.rxps</code> shows what is in effect, and <code>set radio.rxps off</code> turns it off."
    },
    {
     "id": "ps-5",
     "q": "Can I miss packets with it on?",
     "a": "The named levels assume senders with a 16-symbol preamble (MeshCore 1.15 and older), so they catch everyone. A <code>preamble 32</code> profile sleeps longer, but misses some packets from 1.15 senders. On the T-Echo, PowerSaving 18 reported a receive problem; <code>set radio.rxps off</code> is the cure there."
    },
    {
     "id": "ps-6",
     "q": "Can I turn it on remotely?",
     "a": "No. It is a radio setting, so remote control refuses it; use the console or an admin login over the mesh. <code>get radio.rxps</code> can be read remotely."
    },
    {
     "id": "ps-7",
     "q": "Is all of EasySkyMesh in lou?",
     "a": "No, only the radio's RX sleep and the SX1262 fix it needs. Its changed defaults (power saving on for new installs, FEM gain, TX power), GPS power saving and companion power saving are not taken. A node that never types <code>set radio.rxps</code> runs as MeshCore 1.18."
    },
    {
     "id": "ps-8",
     "q": "Can I lower Wi-Fi power on an Observer?",
     "a": "<code>set wifi.powersave none\\|min\\|max</code>, <code>none</code> by default. If the node keeps losing Wi-Fi, the Observer's own troubleshooting advice is <code>set wifi.powersave none</code>."
    }
   ]
  },
  {
   "h": "lou: auto-reply",
   "items": [
    {
     "id": "ar-1",
     "q": "What does auto-reply do?",
     "a": "A repeater that hears <code>test</code> on its region's test channel, for example <code>#test-se-jkp</code>, answers with the SNR and RSSI it heard you at, the hop count and the repeaters your message passed. The channel follows the node's <code>region home</code>."
    },
    {
     "id": "ar-2",
     "q": "How do I turn it on?",
     "a": "<code>set autoreply on</code>. The node needs a home region first: <code>region put se-jkp</code>, <code>region home se-jkp</code>, <code>region save</code> (with your county's name). The picker's settings box writes these lines for the county you choose."
    },
    {
     "id": "ar-3",
     "q": "I sent <code>test</code> and got no answer. Why?",
     "a": "Replies wait 10 to 120 seconds, so be patient. The node answers the same sender at most once every five minutes. Check <code>get autoreply</code> (it must start with <code>on</code>), that the channel name is in lower case, and that the node has a home region."
    },
    {
     "id": "ar-4",
     "q": "What is <code>#test-se</code>?",
     "a": "From lou-19 a node also answers on the national channel, <code>#test-se</code>, so you can test with people in other counties. Replies there cost airtime in the whole country: send one <code>test</code>, wait two minutes and do not repeat it. <code>set autoreply.national off</code> turns it off on a node."
    },
    {
     "id": "ar-5",
     "q": "Will auto-reply flood the mesh?",
     "a": "It is bounded: one reply per sender every five minutes, at most 10 replies per five minutes per node, requests from at most 8 hops by default (<code>autoreply.hops</code>), and each node answers in its own time slot. If you own several repeaters covering the same area, consider turning it on in only one of them."
    },
    {
     "id": "ar-6",
     "q": "Does it still answer on the old <code>#test-&lt;iata&gt;</code> channel?",
     "a": "On an Observer node, yes, while <code>autoreply.legacy</code> is on (the default); <code>set autoreply.legacy off</code> ends it. A node without Wi-Fi has no IATA code and answers only on the region's channel. From lou-22 a reply there also ends with the new channel's name, for example <code>- use #test-se-jkp</code>, at most once a day per sender and in the same message; <code>set autoreply.hint off</code> ends that."
    },
    {
     "id": "ar-7",
     "q": "Can I get a reply only I can see?",
     "a": "Yes. Type <code>test P</code> followed by your own public key, the 64-character code that identifies your companion in the app. The repeater then replies with a private message to you. <code>test D &lt;your public key&gt;</code> sends the reply back down the request's own path, and <code>test S</code> asks for no reply. A plain <code>test</code> is always answered in the channel. To read the private reply you need the repeater as a contact."
    }
   ]
  },
  {
   "h": "lou: remote control",
   "items": [
    {
     "id": "rc-1",
     "q": "What is remote control?",
     "a": "The owner sends console commands signed with the owner's private command key, using mccontrol. An Observer node takes them over MQTT; a node without Wi-Fi takes them over the mesh, from your companion radio or through an Observer node. The node runs a command only if the signature is valid."
    },
    {
     "id": "rc-2",
     "q": "How do I set it up?",
     "a": "Make a key pair, in the picker (\"Generate new\") or with <code>mccontrol keygen</code>, and keep the private half yourself. On the node's console: <code>set cmd.pubkey &lt;64 hex, the public half&gt;</code> and <code>set cmd on</code>. An Observer node then needs a <code>reboot</code>; a mesh-only node does not."
    },
    {
     "id": "rc-2a",
     "q": "What is the command key, and is it the node's key?",
     "a": "No. The command key is a key pair of its own, used only for remote control. It is not the node's identity (the node's public and private key) and not your companion's key. The public half is not secret: you put it on the node with <code>set cmd.pubkey</code>, and the same public key can be on all your nodes, Observer nodes and nodes without Wi-Fi alike. The private half stays with you and is used only in mccontrol, which signs the commands with it. It never leaves your computer or browser."
    },
    {
     "id": "rc-3",
     "q": "What can never be done remotely?",
     "a": "Changing the node's identity or command key, reading or writing passwords and Wi-Fi credentials, erasing, position, role, <code>set repeat</code>, the radio settings, and most transmissions. Everything else the console answers is allowed."
    },
    {
     "id": "rc-4",
     "q": "Can the broker or other users read or fake my commands?",
     "a": "No. Commands and results are sealed between your command key and the node, and a command runs only with a valid signature. The broker still sees which node a message is for, when it was sent and its padded length."
    },
    {
     "id": "rc-5",
     "q": "What if I lose my private command key?",
     "a": "Then you can no longer control the node remotely; only a new command key set over a cable helps. While you still have the old command key, <code>rekey &lt;new public command key&gt;</code> replaces it remotely, and the new key takes over when it first signs a command."
    },
    {
     "id": "rc-6",
     "q": "My node is on a mast. Can I give it a command key without a cable?",
     "a": "Yes, the first command key only. Log in as admin over the mesh and run <code>set cmd.pubkey &lt;public command key&gt;</code>. The node refuses while the admin password is still <code>password</code>, shorter than 8 characters or the same as the guest password. Replacing an existing command key needs the cable, or <code>rekey</code> while you still have the old one."
    },
    {
     "id": "rc-7",
     "q": "How many commands can I send?",
     "a": "50 commands an hour per node, and separately 2 transmissions, in a sliding hour. The limit applies even to correctly signed commands, so a stolen command key cannot turn a node into a flood source."
    },
    {
     "id": "rc-8",
     "q": "Can I reach an Observer node when its Wi-Fi or broker is down?",
     "a": "Yes, over the mesh. With <code>cmd.mesh auto</code> (the default) the node takes signed commands over the air once the broker has been unreachable for 15 minutes. Over that road you can also fix <code>wifi.ssid</code>, <code>wifi.pwd</code> and <code>set cmd on</code>, then <code>reboot</code>."
    },
    {
     "id": "rc-9",
     "q": "Is a whole county changed with one command?",
     "a": "No. There is no topic addressed to more than one node, so a change for many nodes is one signed command to each. mccontrol can send them in turn, spaced out."
    }
   ]
  },
  {
   "h": "lou: the relay",
   "items": [
    {
     "id": "rl-1",
     "q": "What is the relay?",
     "a": "An Observer node with remote control can send a signed command over the air to a node without Wi-Fi and return the answer, without being able to read either. <code>set relay any\\|own\\|off</code>, and <code>get relay</code> shows the state."
    },
    {
     "id": "rl-2",
     "q": "My Observer relays for other owners. What does that cost me? <span class=\"tag\">lou-21</span>",
     "a": "The relay has a fixed airtime budget: 5 % of 15 minutes, then 1 % of the next 15, at most one flood a minute and 100 a day. Other owners together get at most half of the floods, each at most 10 a day (<code>set relay.guest &lt;n&gt;</code>), and your own commands always come first. <code>set relay own</code> keeps it to your own nodes."
    }
   ]
  },
  {
   "h": "lou: nodes without Wi-Fi, and the battery",
   "items": [
    {
     "id": "an-1",
     "q": "How does mccontrol find a node without Wi-Fi? <span class=\"tag\">lou-21</span>",
     "a": "The node sends a signed announce 5 to 60 seconds after start and then every 23 hours, or every 12 when an Observer nearby reliably acknowledges it directly. Any lou-21 Observer node with remote control on hands it to the command server and keeps nothing. mccontrol then lists your node when you unlock your key."
    },
    {
     "id": "an-2",
     "q": "What does the node need to announce itself? <span class=\"tag\">lou-21</span>",
     "a": "A node without Wi-Fi running an <code>rc</code> or <code>arrc</code> file, a command key, <code>set cmd on</code>, and a region (<code>region home</code>, else <code>region default</code>). Without a region it does not announce, since an unscoped flood would cross every county."
    },
    {
     "id": "an-3",
     "q": "Who can read the announce? <span class=\"tag\">lou-21</span>",
     "a": "Anyone can check that the node made it, but its content (uptime, clock, battery, version, name) is sealed to the owner's command key. Others see that the node exists and how often it announces. The server's node list and which Observers heard each node are public."
    },
    {
     "id": "an-4",
     "q": "Can I see the battery of my nodes? <span class=\"tag\">lou-21</span>",
     "a": "Yes. A node without Wi-Fi puts its battery in each announce, and from lou-21 an Observer node's alive message carries it too. mccontrol shows the latest reading with its age and who heard it. The server keeps only the newest announce per node, not a history."
    },
    {
     "id": "an-5",
     "q": "Does a node with a low battery report less? <span class=\"tag\">lou-21</span>",
     "a": "Yes. Under <code>announce.low</code> (3600 mV by default) it reports every 23 hours at most. Under <code>announce.critical</code> (3400 mV) it makes one direct try and falls back to the mesh only every second report. A board that cannot read its battery skips both rules."
    },
    {
     "id": "an-6",
     "q": "What does the announce cost in airtime? <span class=\"tag\">lou-21</span>",
     "a": "About 1.6 s on the air at SF8, 62.5 kHz, CR 4:8, once for the node and once for each repeater that forwards it. Next to an Observer node it is two short direct packets a day instead of a flood."
    }
   ]
  },
  {
   "h": "lou: upkeep (battery cut-off, retransmits, adverts)",
   "items": [
    {
     "id": "up-1",
     "q": "What does the battery cut-off do? <span class=\"tag\">lou-21</span>",
     "a": "Below 3400 mV the node stops forwarding others' packets, and above 3700 mV it starts again. It keeps listening, answers its owner and sends its own adverts. Three readings a minute apart decide, so a dip during a transmission does not trigger it. On by default."
    },
    {
     "id": "up-2",
     "q": "I use a LiFePO4 battery. What should I set? <span class=\"tag\">lou-21</span>",
     "a": "The defaults suit Li-ion. For LiFePO4 set your own, for example <code>set cutoff.stop 2900</code> and <code>set cutoff.resume 3300</code>. If the board reads its battery wrongly, <code>get cutoff</code> shows the reading and <code>set cutoff off</code> turns the rule off."
    },
    {
     "id": "up-3",
     "q": "What if the radio hangs? <span class=\"tag\">lou-21</span>",
     "a": "On nodes without Wi-Fi a watchdog restarts a radio that has heard nothing for longer than three times the longest quiet stretch of the last day, and at least 30 minutes. If that does not help, the node restarts, at most once a day. <code>set watchdog &lt;minutes&gt;</code>, 0 for off."
    },
    {
     "id": "up-4",
     "q": "Why is my node's advert later than the interval says? <span class=\"tag\">lou-21</span>",
     "a": "<code>advert.spread</code> adds a random delay of up to 60 minutes to the node's own flood advert, so nodes that came back together after a power cut do not all advert at once. Adverts are no more frequent than before. <code>set advert.spread 0</code> gives MeshCore's exact interval."
    },
    {
     "id": "up-5",
     "q": "A nearby node adverts every few minutes. Can my repeater ignore it? <span class=\"tag\">lou-21</span>",
     "a": "Yes: <code>set advert.limit &lt;n&gt;</code> forwards at most n flood adverts per sender in 12 hours and drops the rest. Off by default. It is not the same as <code>flood.max.advert</code>, which limits how far an advert travels."
    },
    {
     "id": "up-6",
     "q": "After a power cut, companions stopped updating my node. Is that fixed? <span class=\"tag\">lou-21</span>",
     "a": "Yes. The node stores the newest advert timestamp it has sent, and while its clock is unset it sends one later than that, so companions no longer drop its adverts as replays. There is nothing to set."
    },
    {
     "id": "up-7",
     "q": "What are the <code>retx</code> settings? <span class=\"tag\">lou-21</span>",
     "a": "Two rules for retransmitting floods, both off by default: <code>set retx.dups &lt;n&gt;</code> drops a retransmit once n other copies have been heard, and <code>set retx.stretch &lt;tenths&gt;</code> stretches the delay when the channel is busy. <code>get retx</code> shows both. Whether they help is still to be measured."
    }
   ]
  },
  {
   "h": "lou: the forwarding filter",
   "items": [
    {
     "id": "fi-1",
     "q": "Can I stop my repeater forwarding certain packets? <span class=\"tag\">lou-21</span>",
     "a": "Yes, with up to 8 filter rules by type, route, hops, sender or missing region, for example <code>filter add type=advert hops&gt;3</code>. A new rule only counts what it would drop until you switch it on with <code>filter on &lt;n&gt;</code>. Only forwarding is filtered: what the node hears and sends itself is not."
    },
    {
     "id": "fi-2",
     "q": "Can a filter drop weak signals? <span class=\"tag\">lou-21</span>",
     "a": "No, on purpose: weak traffic shows the marginal links a coverage map exists to reveal. To stop forwarding a whole region, use MeshCore's <code>region denyf</code>. Filters can be read and changed over remote control."
    }
   ]
  },
  {
   "h": "lou: the owner's mesh clock",
   "items": [
    {
     "id": "cl-1",
     "q": "My node has no time server. How does it get the time? <span class=\"tag\">lou-21</span>",
     "a": "It takes the time from the adverts of your other nodes, those with the same command key, and from nobody else. Only nodes with remote control and a command key offer or take the time. <code>set clock.mesh on\\|off</code>, on by default."
    },
    {
     "id": "cl-2",
     "q": "Can I set a node's clock remotely? <span class=\"tag\">lou-21</span>",
     "a": "Yes, <code>time &lt;epoch&gt;</code> over remote control, on MQTT and over the mesh, forward or back. The console's own <code>time</code> still only moves the clock forward."
    }
   ]
  },
  {
   "h": "lou: signed automatic updates",
   "items": [
    {
     "id": "ot-1",
     "q": "Can the node update itself?",
     "a": "An Observer node can: <code>ota check</code> reports what is on offer and <code>ota update</code> installs it. <code>set ota.auto on</code> (off by default) makes it check every 24 hours and install by itself, after a random wait of up to an hour and never between 00 and 06 local time (<code>set timezone.offset</code>)."
    },
    {
     "id": "ot-2",
     "q": "How do I know an update is genuine?",
     "a": "Each release is signed with a release key, which is never the command key. The node checks the signature before it downloads anything and the image's hash before it boots it. A locally built image without the release key refuses every update."
    },
    {
     "id": "ot-3",
     "q": "What if an update is bad?",
     "a": "The new image is kept only once it has proved itself: it has run a signed command, or published to MQTT and run ten minutes, and the radio has worked. Until then any restart returns the node to the previous image. A cable-flashed image is never rolled back."
    },
    {
     "id": "ot-4",
     "q": "Can nodes without Wi-Fi update over the air?",
     "a": "Not from lou. A mesh-only board is updated by USB, or on nRF52 by Bluetooth with the DFU package and the nRF Connect or nRF DFU app, as stock MeshCore. There is no update over the mesh."
    },
    {
     "id": "ot-4a",
     "q": "Why can nodes not be updated over the mesh?",
     "a": "It takes too long and costs too much airtime. We measured the difference between two of our releases (lou-20 and lou-21rc): even as the smallest possible patch an update is 47 kB for a RAK4631, 99 kB for a Heltec V3 without Wi-Fi and 135 kB for a Heltec V3 Observer. That is 270 to 770 packets of 1.7 seconds each, 8 to 22 minutes of airtime to a single neighbour. At 1 % of airtime, which is what a node can reasonably use, it takes 13 to 37 hours per neighbour and hop, and every node in range hears it."
    },
    {
     "id": "ot-4b",
     "q": "How big is a whole firmware file compared with an update?",
     "a": "A whole file is 0.5 to 1.75 MB. Compressed it is still 0.3 to 1 MB, that is 50 to 170 minutes of airtime per neighbour. That is why nodes without Wi-Fi are updated over USB or, on nRF52, over Bluetooth."
    },
    {
     "id": "ot-5",
     "q": "Can I try a test version on one node? <span class=\"tag\">lou-21</span>",
     "a": "Yes: <code>ota branch beta</code>, then <code>ota update</code>; <code>ota branch prod</code> puts the node back on the normal releases. A pre-release is never offered to nodes on the normal channel."
    },
    {
     "id": "ot-6",
     "q": "Can I start an update remotely?",
     "a": "Yes. <code>ota update</code> and <code>set ota.auto on</code> can be sent over remote control, to one node at a time."
    }
   ]
  },
  {
   "h": "lou: auto-scope (from lou-22)",
   "items": [
    {
     "id": "as-1",
     "q": "What is auto-scope?",
     "a": "It is in every full lou-22 file (<code>asarrc</code>): tick Auto-scope on this page. A repeater declares the scope that companions near it should use when nothing else sets one, so the node's region is set automatically for repeaters and companions. The lou companion learns it from the repeaters nearby."
    }
   ]
  },
  {
   "h": "Updating, flashing and going back",
   "items": [
    {
     "id": "ud-1",
     "q": "Will an update keep my settings?",
     "a": "Choose \"Update\" and the node keeps its settings and identity. \"New install\" erases the whole flash, settings too. The <code>.uf2</code> files never erase anything."
    },
    {
     "id": "ud-2",
     "q": "How do I flash an ESP32 board?",
     "a": "In Chrome or Edge, press \"Flash via USB\" on the page and choose the port. The page checks the file's checksum, the chip and the flash size before it writes. With \"Update\" it also makes sure the new version starts. If the page cannot flash your board, the commands are under \"With esptool\" below the file."
    },
    {
     "id": "ud-3",
     "q": "How do I flash an nRF52 or RP2040 board?",
     "a": "nRF52: choose your board on this page and press <b>Flash via USB</b> in Chrome or Edge. Or double-click reset so the board shows up as a USB drive, and copy the <code>.uf2</code> file to it. RP2040: hold BOOTSEL while you connect it, then copy the <code>.uf2</code>. The board restarts by itself."
    },
    {
     "id": "ud-4",
     "q": "The board does not answer when I flash.",
     "a": "Hold down BOOT, press RESET, release BOOT and try again. Use a USB data cable, not a charge-only one."
    },
    {
     "id": "ud-5",
     "q": "I flashed a new version but <code>ver</code> still shows the old one.",
     "a": "Flash it again from the page: choose \"Update\" and press \"Flash via USB\". The page makes sure the new version starts, and your settings are kept. The node was updated over Wi-Fi before and still starts the copy it got then.<details class=\"esptool\"><summary>With esptool</summary><p>This command makes the board start the file you wrote over USB. The settings are kept.</p><pre>esptool.py erase_region 0xe000 0x2000</pre></details>"
    },
    {
     "id": "ud-6",
     "q": "My ESP32 runs stock MeshCore. Can I update without losing settings?",
     "a": "Try \"Update\" first. If the page says the board has no app slot at <code>0x10000</code> or the file does not fit, choose \"New install\". Before that, save <code>get prv.key</code> from the serial console, and after it put the identity back with <code>set prv.key &lt;hex&gt;</code> and <code>reboot</code>."
    },
    {
     "id": "ud-7",
     "q": "My node runs agessaman's Observer. Can I move to lou and keep everything?",
     "a": "Yes: an update keeps every setting, including Wi-Fi and the MQTT slots. Then turn on what you want: <code>set autoreply on</code>, or a command key and <code>set cmd on</code>. From then on the node takes its updates from lou's releases."
    },
    {
     "id": "ud-8",
     "q": "What changes when I update from lou-20? <span class=\"tag\">lou-21</span>",
     "a": "An Observer node on <code>ar</code> or <code>rc</code> moves to the full image, and the feature it lacked starts off: <code>set autoreply on</code>, or <code>set cmd on</code> and <code>reboot</code>. The old command scheme is gone, so use a current mccontrol. The relay default becomes <code>any</code>; <code>set relay own</code> to keep it to yourself."
    },
    {
     "id": "ud-9",
     "q": "Which version does the page give me?",
     "a": "The latest full release, unless you choose another under \"Version\". Every file is also on the releases page on GitHub. A release candidate is for testers: no node updates to it by itself."
    },
    {
     "id": "ud-10",
     "q": "How do I go back to stock MeshCore or the Observer?",
     "a": "Flash it by cable: stock MeshCore from the official MeshCore flasher, or the Observer from observer.gessaman.com. Save <code>get prv.key</code> first, so you can keep the node's identity after a new install. A lou node never moves to them over the air, because it only takes updates from lou's channel."
    },
    {
     "id": "ud-11",
     "q": "Can I go back to an older lou version?",
     "a": "Yes, by cable; over the air a lower version is never offered. Settings files only grow, so an older lou reads the settings it knows, and the command key, counter and slot survive a return to lou-18. Auto-reply on firmware older than settings format 5 comes up off."
    }
   ]
  }
 ],
 "sv": [
  {
   "h": "Kom igång",
   "items": [
    {
     "id": "gs-1",
     "q": "Vad är lou-firmware?",
     "a": "Det är repeater-firmware för MeshCore från sweden-mesh med två tillägg: repeatrar som svarar på <code>test</code> så att meshet kan mäta sig självt, och fjärrstyrning med signerade kommandon. Den byggs både på vanlig MeshCore och på agessamans Observer-firmware. Det är inte MeshCores officiella firmware."
    },
    {
     "id": "gs-2",
     "q": "Jag är ny på MeshCore. Ska jag börja med lou?",
     "a": "Troligen inte. Börja med den vanliga firmwaren i MeshCores officiella flasher. Vill du bara att noden rapporterar till MQTT räcker agessamans Observer-firmware. lou är till för dig som vill ha autosvar på länets testkanal eller fjärrstyrning, med eller utan Observerns MQTT-rapportering."
    },
    {
     "id": "gs-3a",
     "q": "Behöver jag en särskild companion-firmware för lou-repeatrar?",
     "a": "Nej. Din vanliga companion fungerar med lou-repeatrar precis som med andra MeshCore-repeatrar, oavsett om den kör MeshCores officiella firmware eller en annan. Allt lou lägger till sker i repeatern, och appen ser en vanlig repeater."
    },
    {
     "id": "gs-3",
     "q": "Finns det lou-firmware för companions?",
     "a": "Ja, från lou-22: en lou-companion för 90 kort, med Bluetooth och USB i samma fil och med auto-scope. Välj Companion på den här sidan. Alla appar fungerar med den, eftersom den talar samma protokoll som vanlig MeshCore. lou har inga filer för room server eller sensor. LilyGo T-Lora V2.1-1.6, Station G2 och Station G3 får ingen lou-companion eftersom den inte får plats; behåll vanlig MeshCore där."
    },
    {
     "id": "gs-4",
     "q": "Fungerar min app med lou-repeatrar?",
     "a": "Ja. En lou-repeater är en MeshCore-repeater, så appen loggar in och administrerar den som vilken annan som helst. För autosvar lägger du bara till en hashtagkanal, till exempel <code>#test-se-jkp</code>, och skickar <code>test</code>. Kanalens krypteringsnyckel räknas fram ur namnet, så inget lösenord behöver delas."
    },
    {
     "id": "gs-5",
     "q": "Är allt påslaget efter flashningen?",
     "a": "Nej. Varje funktion är avstängd tills ägaren slår på den: <code>set autoreply on</code> för autosvar, och en kommandonyckel (se Fjärrstyrning) plus <code>set cmd on</code> för fjärrstyrning. En fil med båda funktionerna låter den du inte valt vara avstängd."
    },
    {
     "id": "gs-6",
     "q": "Var skriver jag kommandona?",
     "a": "I nodens konsol via USB (115200 baud), till exempel under Console i MeshCores webbflashare. Skicka ett kommando i taget och vänta på svaret. Du kan också logga in som admin från MeshCore-appen och använda dess kommandorad över meshet."
    },
    {
     "id": "gs-7",
     "q": "Ställer sidan in noden åt mig?",
     "a": "När du valt fil visar sidan konsolkommandona för funktionerna du valt, till exempel län, wifi och kartkod. Det du skriver där stannar i webbläsaren och sparas inte."
    }
   ]
  },
  {
   "h": "Hårdvara och filer",
   "items": [
    {
     "id": "hw-1",
     "q": "Vad betyder <code>ar</code>, <code>rc</code> och <code>arrc</code>?",
     "a": "<code>ar</code> är autosvar, <code>rc</code> är fjärrstyrning och <code>arrc</code> är båda. Från lou-22 finns också <code>as</code>, auto-scope, och varje kort får en fil med alla tre, <code>asarrc</code>, där varje del är avstängd tills du slår på den; de fyra minsta korten (RAK3x72, Tiny Relay, Wio-E5, Wio-E5 mini) får <code>asar</code> och <code>asrc</code>, eftersom alla tre inte får plats. Koden står i filnamnet och i det <code>ver</code> skriver ut, till exempel <code>esp32s3-v1.19.0-lou-22-asarrc-&lt;hash&gt;</code>."
    },
    {
     "id": "hw-9",
     "q": "Kan jag få lou utan autosvar, fjärrstyrning och auto-scope?",
     "a": "Ja, från lou-25: avmarkera alla tre på den här sidan. Filen, <code>base</code>, är MeshCore eller Observer med lou:s rättningar och batteriskydd; MeshCore får också lou:s radiovakt, Observer har en egen. På kort med nRF52 skyddar den också inställningarna vid strömavbrott, och Observer-filen uppdaterar sig själv över wifi med signerade uppdateringar. Vill du ha någon av de tre senare flashar du en fil som har den som en uppdatering: inställningarna blir kvar. På en Observer med wifi kan du i stället skriva <code>ota switch full</code> (och <code>ota switch base</code> för att gå tillbaka); autosvar och fjärrstyrning är då avstängda tills du slår på dem. Efter flashning är en funktion du inte har använt förut avstängd tills du slår på den; en du har använt kommer tillbaka som du lämnade den."
    },
    {
     "id": "hw-2",
     "q": "Vilken fil passar mitt kort?",
     "a": "Låt sidan välja: typ av nod, din hårdvara, grundfirmware, funktioner och uppdatering eller ny installation ger en fil. När du har valt kort visar den bara det som finns för kortet. Ett kort med wifi kan bli en Observer-nod, och alla kort som stöds kan bli en nod utan wifi."
    },
    {
     "id": "hw-3",
     "q": "Vad skiljer en Observer-nod från en nod utan wifi (core)?",
     "a": "En Observer-nod har wifi, rapporterar till MQTT och uppdaterar sig själv över wifi. Observer-filen finns för 33 ESP32-kort. En nod utan wifi kör en core-fil: vanlig MeshCore med våra funktioner, för 93 kort (ESP32, nRF52, RP2040, STM32). Den har varken wifi eller MQTT och uppdateras via USB eller Bluetooth."
    },
    {
     "id": "hw-4",
     "q": "Varför finns det bara en Observer-fil per kort?",
     "a": "(lou-21) Från lou-21 får ett Observer-kort en enda fil, <code>arrc</code>, där varje funktion är avstängd tills en inställning slår på den. En nod med en äldre <code>ar</code>- eller <code>rc</code>-fil uppdateras till den, och funktionen den saknade är avstängd från början."
    },
    {
     "id": "hw-5",
     "q": "Mitt kort har wifi men jag vill inte ha wifi på en solcellsplats. Kan jag ta en fil utan wifi?",
     "a": "Ja. Core-filerna finns även för ESP32-kort byggda som vanliga repeatrar, utan wifi och MQTT. Fjärrstyrningen går då bara över meshet, och strömsparläget för radion finns med."
    },
    {
     "id": "hw-6",
     "q": "Finns det en <code>arrc</code>-fil för alla kort?",
     "a": "Nästan. Wio-E5 mini har ingen <code>arrc</code>-fil eftersom den inte får plats i flashminnet, men <code>ar</code> och <code>rc</code> finns. <code>arrc</code>-filerna för RAK3x72, Tiny Relay och Wio-E5 saknar underhållsreglerna av samma skäl."
    },
    {
     "id": "hw-7",
     "q": "Vilket filformat använder mitt kort?",
     "a": "ESP32: en <code>.bin</code>, skriven på <code>0x10000</code> vid uppdatering eller som sammanslagen fil på <code>0x0</code> vid ny installation. nRF52: en <code>.uf2</code> via USB, eller ett <code>.zip</code>-paket (DFU) via Bluetooth. RP2040: en <code>.uf2</code>. STM32: en <code>.hex</code>, skriven med STM32CubeProgrammer."
    },
    {
     "id": "hw-8",
     "q": "Finns det en fil för room server eller sensor?",
     "a": "Nej. lou bygger bara repeatrar."
    }
   ]
  },
  {
   "h": "MeshCores egna funktioner",
   "items": [
    {
     "id": "mc-1",
     "q": "Är det fortfarande en vanlig MeshCore-repeater?",
     "a": "Ja. Vår kod ligger i egna filer och anropas från några få ställen i repeatern. Några underhållsregler är på från början och skiljer sig från vanlig MeshCore: vidarebefordringen stannar vid låg batterinivå, nodens egen flood-advert skickas vid en slumpad tid upp till 60 minuter efter att den ska gå, och på noder utan wifi startar en watchdog om en tyst radio."
    },
    {
     "id": "mc-2",
     "q": "Stöds regioner och scopes?",
     "a": "Ja, MeshCores egna regionkommandon: <code>region put &lt;namn&gt;</code>, <code>region home &lt;namn&gt;</code>, <code>region default &lt;namn&gt;</code>, <code>region allowf</code>, <code>region denyf</code> och <code>region save</code>. Gränser för antal hopp sätts med <code>flood.max</code>, <code>flood.max.unscoped</code> och <code>flood.max.advert</code>."
    },
    {
     "id": "mc-3",
     "q": "Kan jag ändra regioner på distans?",
     "a": "Ja. Fjärrstyrningen släpper igenom alla regionkommandon, så en ändring är ett signerat kommando per nod. Var försiktig med <code>region denyf *</code> och <code>region remove</code>: de kan stänga ute en repeater från sitt eget område, och noden ifrågasätter inte ett signerat kommando."
    },
    {
     "id": "mc-4",
     "q": "Hur ser jag nodens grannar?",
     "a": "<code>neighbors</code> listar de senaste (högst 8), <code>discover.neighbors</code> frågar efter grannar på noll hopp, och <code>neighbor.remove &lt;början av nodens publika nyckel&gt;</code> tar bort en."
    },
    {
     "id": "mc-5",
     "q": "Hur ofta skickar repeatern adverts?",
     "a": "Flood-adverten styrs av <code>set flood.advert.interval &lt;timmar&gt;</code> (3-168, 47 som standard på en repeater). Adverten på noll hopp styrs av <code>set advert.interval &lt;minuter&gt;</code> (60-240, eller 0 för av). <code>advert</code> och <code>advert.zerohop</code> skickar en direkt."
    },
    {
     "id": "mc-6",
     "q": "Vilka är admin- och gästlösenorden?",
     "a": "Adminlösenordet är <code>password</code> tills du byter det med <code>password &lt;nytt&gt;</code>. Gästlösenordet är tomt på en repeater tills du sätter det med <code>set guest.password &lt;lösenord&gt;</code>. I lou får en avsändare som anger fel lösenord 5 gånger inget svar på 10 minuter."
    },
    {
     "id": "mc-7",
     "q": "Kan jag administrera den på distans från MeshCore-appen?",
     "a": "Ja, som vilken MeshCore-repeater som helst: logga in med adminlösenordet och använd kommandoraden. En skillnad på ESP32: <code>start ota</code> och wifi-inställningens accesspunkt svarar bara i seriekonsolen, eftersom de öppnar kortet för alla inom räckhåll. På nRF52 kan en admin fortfarande starta DFU via Bluetooth med <code>start ota</code>."
    },
    {
     "id": "mc-8",
     "q": "Hur ställer jag in radion?",
     "a": "<code>set radio &lt;frekv&gt;,&lt;bw&gt;,&lt;sf&gt;,&lt;cr&gt;</code> med komman och utan mellanslag, och <code>set tx &lt;dBm&gt;</code>. En radioändring gäller efter nästa omstart. Radioinställningar går inte att ändra med fjärrstyrning: ett felaktigt värde skulle ta noden ur meshet utan väg tillbaka på distans."
    },
    {
     "id": "mc-9",
     "q": "Läser den sensorer och batteri?",
     "a": "Ja, om kortet har dem: <code>sensor list</code> och <code>sensor get &lt;namn&gt;</code> i konsolen, och GPS-kommandon på kort byggda med GPS. Med fjärrstyrning ger <code>get sensors</code> batteri, processorns temperatur och sensorvärden på en rad, utan position."
    },
    {
     "id": "mc-10",
     "q": "Kan noden lyssna utan att repetera?",
     "a": "Ja: <code>set repeat off</code>. Det går inte att skicka med fjärrstyrning, så en läckt kommandonyckel kan inte tysta en region."
    },
    {
     "id": "mc-11",
     "q": "Kan jag behålla nodens identitet när jag flashar om?",
     "a": "Ja. Kör <code>get prv.key</code> i seriekonsolen innan du flashar och spara värdet säkert. Efter en ny installation ger <code>set prv.key &lt;hex&gt;</code> och <code>reboot</code> tillbaka samma identitet. En ny identitet är en ny nod för meshet, kartorna och kontakterna."
    },
    {
     "id": "mc-12",
     "q": "Hur är det med bridge-läget?",
     "a": "MeshCores bridge-läge <code>bridge.enabled</code> finns kvar. På en Observer-nod är bridge MQTT-anslutningen, som styrs per riktning med <code>mqtt.rx</code> och <code>mqtt.tx</code>."
    }
   ]
  },
  {
   "h": "Observer-funktioner",
   "items": [
    {
     "id": "ob-1",
     "q": "Kan jag köra den som observer?",
     "a": "Ja. Ett kort med wifi blir en Observer-nod med Observer-filen. Kör <code>set wifi.ssid &lt;namn&gt;</code>, <code>set wifi.pwd &lt;lösenord&gt;</code>, <code>set mqtt.iata &lt;IATA&gt;</code> och <code>set mqtt1.preset meshat.se</code>, och sedan <code>reboot</code>. Noden skickar då det den hör till den svenska kartan."
    },
    {
     "id": "ob-2",
     "q": "Vad är kartkoden (IATA)?",
     "a": "Flygplatskoden för din trakt, den som noderna nära dig använder på meshat.se, till exempel <code>JKG</code>. Alla förval utom <code>meshrank</code> har den i ämnet, så den måste vara satt."
    },
    {
     "id": "ob-3",
     "q": "Kan den rapportera till fler än en server?",
     "a": "Ja. Det finns sex platser, var och en med ett förval (<code>meshat.se</code>, <code>analyzer-eu</code>, <code>meshmapper</code> och många fler), <code>custom</code> eller <code>none</code>. Ett kort utan PSRAM kör högst två TLS-anslutningar samtidigt."
    },
    {
     "id": "ob-4",
     "q": "Vad skickar Observern?",
     "a": "Status, paketen den hör med radiodata och, på kort byggda för det, en lista över grannar på noll hopp, under <code>meshcore/&lt;IATA&gt;/&lt;nodens publika nyckel&gt;/</code>. Råa paket är avstängda som standard (<code>set mqtt.raw on</code>)."
    },
    {
     "id": "ob-5",
     "q": "Kan jag välja vilka pakettyper en server får?",
     "a": "Ja, per plats: <code>set mqtt1.filter txt_msg,advert</code>, <code>set mqtt1.filter none</code> för bara status, eller <code>set mqtt1.filter</code> utan värde för alla. Det ändrar bara vad som skickas till servern, inte vad noden vidarebefordrar."
    },
    {
     "id": "ob-6",
     "q": "Finns det en webbsida för inställningarna?",
     "a": "Ja. <code>start webconfig</code> visar en inställningssida på nodens adress i det lokala nätet, bakom adminlösenordet, för wifi, radio, MQTT-platser och filter. I lou startar den öppna accesspunkten för första inställningen bara från seriekonsolen."
    },
    {
     "id": "ob-7",
     "q": "Kan noden varna mig när wifi eller servern ligger nere?",
     "a": "Ja, med felvarningar: en rad i en gruppkanal på LoRa, skickad över meshet eftersom det är MQTT som fallerat. <code>set alert.hashtag &lt;namn&gt;</code>, <code>alert test</code>, sedan <code>set alert on</code>. Den vägrar Public-kanalen, <code>#test</code> och <code>#bot</code>."
    },
    {
     "id": "ob-8",
     "q": "Kan jag övervaka den med SNMP?",
     "a": "Ja, en SNMP v2c-agent som bara kan läsas, avstängd som standard: <code>set snmp on</code> och en omstart."
    },
    {
     "id": "ob-9",
     "q": "Uppdateras en lou-Observer från observer.gessaman.com?",
     "a": "Nej. En nod tar bara uppdateringar från kanalen den flashades från, och för lou är det sweden-mesh-versionerna på GitHub. Vill du byta till agessamans Observer flashar du den med kabel."
    },
    {
     "id": "ob-10",
     "q": "Min MQTT-plats visar <code>refused: clock?</code>. Vad är fel?",
     "a": "(lou-21) Servern vägrade inloggningen medan ingen tidsserver hade bekräftat nodens klocka. Noden försöker synka tiden igen av sig själv. Om felet finns kvar: kontrollera att nätet släpper igenom NTP, eller ställ klockan i konsolen med <code>time &lt;epoch&gt;</code>."
    },
    {
     "id": "ob-11",
     "q": "Har Observern en egen watchdog för radion?",
     "a": "Ja: <code>set radio.watchdog &lt;0-120&gt;</code> (minuter, 5 som standard, 0 för av) startar om mottagningen när radion inte rapporterat något på så lång tid. I ett mesh som är tyst länge åt gången: höj värdet eller sätt 0."
    }
   ]
  },
  {
   "h": "EasySkyMesh och strömsparläge",
   "items": [
    {
     "id": "ps-1",
     "q": "Finns det ett strömsparläge?",
     "a": "Två. MeshCores eget <code>powersaving on</code> låter processorn sova mellan händelserna. Noder utan wifi har också radions strömsparläge från IoTThinks PowerSaving 18 (EasySkyMesh), som låter radion sova mellan korta lyssningsfönster: <code>set radio.rxps balanced</code>. Båda är avstängda från början, och båda behövs för hela besparingen."
    },
    {
     "id": "ps-2",
     "q": "Hur mycket sparar radions strömsparläge?",
     "a": "IoTThinks mätte en RAK4631 till 0,9-6,0 mA med det, mot 6,0 mA med bara processorns sömnläge."
    },
    {
     "id": "ps-3",
     "q": "Vilka kort och radioenheter har det?",
     "a": "Noder utan wifi med radion SX1262 eller LR1110. Andra radioenheter svarar <code>supported=no</code> och lyssnar hela tiden. Observer-noder saknar det, eftersom wifi drar mycket mer än radion, och det gör även STM32-korten (RAK3172, Wio-E5)."
    },
    {
     "id": "ps-4",
     "q": "Vilken nivå ska jag välja?",
     "a": "<code>balanced</code> (nivå 6) är en mellannivå, <code>conservative</code> lyssnar mer och <code>max</code> mindre. <code>overdrive</code> och <code>riskyWorkingMax</code> går utanför databladets tider, och <code>riskyWorkingMax</code> tappar ungefär 2 % av paketen med avsikt. <code>get radio.rxps</code> visar vad som gäller, och <code>set radio.rxps off</code> stänger av det."
    },
    {
     "id": "ps-5",
     "q": "Kan jag missa paket när det är på?",
     "a": "De namngivna nivåerna räknar med avsändare med en preamble på 16 symboler (MeshCore 1.15 och äldre), så de fångar alla. En profil med <code>preamble 32</code> sover längre men missar en del paket från avsändare med 1.15. På T-Echo rapporterade PowerSaving 18 ett mottagningsfel, och där hjälper <code>set radio.rxps off</code>."
    },
    {
     "id": "ps-6",
     "q": "Kan jag slå på det på distans?",
     "a": "Nej. Det är en radioinställning, så fjärrstyrningen vägrar den. Använd konsolen eller en admininloggning över meshet. <code>get radio.rxps</code> går att läsa på distans."
    },
    {
     "id": "ps-7",
     "q": "Finns hela EasySkyMesh i lou?",
     "a": "Nej, bara radions sömnläge och den rättning för SX1262 som det kräver. Dess ändrade standardvärden (strömsparläge på vid ny installation, FEM-förstärkning, sändareffekt), GPS-strömsparläget och strömsparläget för companions är inte med. En nod som aldrig får <code>set radio.rxps</code> beter sig som MeshCore 1.18."
    },
    {
     "id": "ps-8",
     "q": "Kan jag sänka wifi-förbrukningen på en Observer?",
     "a": "<code>set wifi.powersave none\\|min\\|max</code>, <code>none</code> som standard. Tappar noden wifi ofta är Observerns eget felsökningsråd <code>set wifi.powersave none</code>."
    }
   ]
  },
  {
   "h": "lou: autosvar",
   "items": [
    {
     "id": "ar-1",
     "q": "Vad gör autosvaret?",
     "a": "En repeater som hör <code>test</code> i regionens testkanal, till exempel <code>#test-se-jkp</code>, svarar med SNR och RSSI som den hörde dig med, antal hopp och vilka repeatrar meddelandet passerade. Kanalen följer nodens <code>region home</code>."
    },
    {
     "id": "ar-2",
     "q": "Hur slår jag på det?",
     "a": "<code>set autoreply on</code>. Noden behöver först en hemregion: <code>region put se-jkp</code>, <code>region home se-jkp</code>, <code>region save</code> (med ditt läns namn). Inställningsrutan på sidan skriver de raderna för länet du väljer."
    },
    {
     "id": "ar-3",
     "q": "Jag skickade <code>test</code> och fick inget svar. Varför?",
     "a": "Svaren dröjer 10 till 120 sekunder, så ha tålamod. Noden svarar samma avsändare högst en gång per fem minuter. Kontrollera <code>get autoreply</code> (det ska börja med <code>on</code>), att kanalnamnet är skrivet med små bokstäver och att noden har en hemregion."
    },
    {
     "id": "ar-4",
     "q": "Vad är <code>#test-se</code>?",
     "a": "Från lou-19 svarar noden också i den nationella kanalen <code>#test-se</code>, så att man kan testa med folk i andra län. Svaren där kostar sändningstid i hela landet: skicka ett <code>test</code>, vänta två minuter och upprepa det inte. <code>set autoreply.national off</code> stänger av den på en nod."
    },
    {
     "id": "ar-5",
     "q": "Kommer autosvaret att översvämma meshet?",
     "a": "Det är begränsat: ett svar per avsändare var femte minut, högst 10 svar per fem minuter och nod, frågor från högst 8 hopp bort som standard (<code>autoreply.hops</code>), och varje nod svarar i sin egen tidslucka. Har du flera repeatrar som täcker samma område kan det räcka att slå på det i en av dem."
    },
    {
     "id": "ar-6",
     "q": "Svarar den fortfarande i den gamla kanalen <code>#test-&lt;iata&gt;</code>?",
     "a": "På en Observer-nod ja, så länge <code>autoreply.legacy</code> är på (standard). <code>set autoreply.legacy off</code> stänger av det. En nod utan wifi har ingen IATA-kod och svarar bara i regionens kanal. Från lou-22 avslutas ett svar där också med den nya kanalens namn, till exempel <code>- use #test-se-jkp</code>, högst en gång per dygn och avsändare och i samma meddelande. <code>set autoreply.hint off</code> stänger av det."
    },
    {
     "id": "ar-7",
     "q": "Kan jag få ett svar som bara jag ser?",
     "a": "Ja. Skriv <code>test P</code> följt av din egen publika nyckel, den 64 tecken långa koden som identifierar din companion i appen. Då svarar repeatern med ett privat meddelande till dig. <code>test D &lt;din publika nyckel&gt;</code> skickar svaret tillbaka längs frågans egen väg, och <code>test S</code> ber om inget svar. Ett vanligt <code>test</code> besvaras alltid i kanalen. För att kunna läsa det privata svaret behöver du ha repeatern som kontakt."
    }
   ]
  },
  {
   "h": "lou: fjärrstyrning",
   "items": [
    {
     "id": "rc-1",
     "q": "Vad är fjärrstyrning?",
     "a": "Ägaren skickar konsolkommandon signerade med ägarens privata kommandonyckel, med verktyget mccontrol. En Observer-nod tar emot dem via MQTT. En nod utan wifi tar emot dem över meshet, från din companion-radio eller via en Observer-nod. Noden kör ett kommando bara om signaturen stämmer."
    },
    {
     "id": "rc-2",
     "q": "Hur ställer jag in det?",
     "a": "Skapa ett nyckelpar, på sidan (”Generera ny”) eller med <code>mccontrol keygen</code>, och behåll den privata halvan själv. I nodens konsol: <code>set cmd.pubkey &lt;64 hextecken, den publika halvan&gt;</code> och <code>set cmd on</code>. En Observer-nod behöver sedan <code>reboot</code>, en nod utan wifi behöver det inte."
    },
    {
     "id": "rc-2a",
     "q": "Vad är kommandonyckeln, och är det nodens nyckel?",
     "a": "Nej. Kommandonyckeln är ett eget nyckelpar som bara används för fjärrstyrning. Det är inte nodens egen identitet (nodens publika och privata nyckel) och inte din companions nyckel. Den publika halvan är inte hemlig: den lägger du in på noden med <code>set cmd.pubkey</code>, och samma publika nyckel kan stå på alla dina noder, både Observer-noder och noder utan wifi. Den privata halvan behåller du själv och använder bara i mccontrol, som signerar kommandona med den. Den lämnar aldrig din dator eller webbläsare."
    },
    {
     "id": "rc-3",
     "q": "Vad går aldrig att göra på distans?",
     "a": "Byta nodens identitet eller kommandonyckel, läsa eller skriva lösenord och wifi-uppgifter, radera, position, roll, <code>set repeat</code>, radioinställningarna och de flesta sändningar. Allt annat som konsolen svarar på är tillåtet."
    },
    {
     "id": "rc-4",
     "q": "Kan servern eller andra användare läsa eller förfalska mina kommandon?",
     "a": "Nej. Kommandon och svar är krypterade mellan din kommandonyckel och noden, och ett kommando körs bara med giltig signatur. Servern ser ändå vilken nod ett meddelande gäller, när det skickades och dess utfyllda längd."
    },
    {
     "id": "rc-5",
     "q": "Vad händer om jag tappar min privata kommandonyckel?",
     "a": "Då kan du inte längre styra noden på distans, och bara en ny kommandonyckel via kabel hjälper. Så länge du har den gamla kommandonyckeln byter <code>rekey &lt;ny publik kommandonyckel&gt;</code> den på distans, och den nya tar över när den första gången signerar ett kommando."
    },
    {
     "id": "rc-6",
     "q": "Min nod sitter i en mast. Kan jag ge den en kommandonyckel utan kabel?",
     "a": "Ja, men bara den första. Logga in som admin över meshet och kör <code>set cmd.pubkey &lt;publik kommandonyckel&gt;</code>. Noden vägrar så länge adminlösenordet är <code>password</code>, kortare än 8 tecken eller samma som gästlösenordet. Att byta en befintlig kommandonyckel görs med kabel, eller med <code>rekey</code> så länge du har den gamla."
    },
    {
     "id": "rc-7",
     "q": "Hur många kommandon kan jag skicka?",
     "a": "50 kommandon i timmen per nod, och för sig 2 sändningar, räknat över en glidande timme. Gränsen gäller även korrekt signerade kommandon, så en stulen kommandonyckel kan inte göra en nod till en källa för floods."
    },
    {
     "id": "rc-8",
     "q": "Kan jag nå en Observer-nod när dess wifi eller server ligger nere?",
     "a": "Ja, över meshet. Med <code>cmd.mesh auto</code> (standard) tar noden emot signerade kommandon via radio när servern varit onåbar i 15 minuter. Den vägen kan du också rätta <code>wifi.ssid</code>, <code>wifi.pwd</code> och <code>set cmd on</code>, och sedan köra <code>reboot</code>."
    },
    {
     "id": "rc-9",
     "q": "Ändras ett helt län med ett kommando?",
     "a": "Nej. Det finns inget ämne som går till mer än en nod, så en ändring för många noder är ett signerat kommando till var och en. mccontrol kan skicka dem i tur och ordning, utspritt i tid."
    }
   ]
  },
  {
   "h": "lou: reläet",
   "items": [
    {
     "id": "rl-1",
     "q": "Vad är reläet?",
     "a": "En Observer-nod med fjärrstyrning kan skicka ett signerat kommando via radio till en nod utan wifi och lämna tillbaka svaret, utan att kunna läsa något av dem. <code>set relay any\\|own\\|off</code>, och <code>get relay</code> visar läget."
    },
    {
     "id": "rl-2",
     "q": "Min Observer vidarebefordrar åt andra ägare. Vad kostar det mig? <span class=\"tag\">lou-21</span>",
     "a": "Reläet har en fast budget för sändningstid: 5 % av 15 minuter, sedan 1 % av nästa 15, högst en flood per minut och 100 per dygn. Andra ägare får tillsammans högst hälften av dessa floods, var och en högst 10 per dygn (<code>set relay.guest &lt;n&gt;</code>), och dina egna kommandon går alltid först. <code>set relay own</code> begränsar reläet till dina egna noder."
    }
   ]
  },
  {
   "h": "lou: noder utan wifi och batteri",
   "items": [
    {
     "id": "an-1",
     "q": "Hur hittar mccontrol en nod utan wifi? <span class=\"tag\">lou-21</span>",
     "a": "Noden skickar ett signerat meddelande 5 till 60 sekunder efter start och sedan var 23:e timme, eller var 12:e när en Observer i närheten brukar kvittera det direkt. Varje lou-21-Observer med fjärrstyrning på lämnar det vidare till kommandoservern och sparar ingenting. mccontrol visar sedan din nod när du låser upp din nyckel."
    },
    {
     "id": "an-2",
     "q": "Vad behöver noden för att meddela sig? <span class=\"tag\">lou-21</span>",
     "a": "En nod utan wifi som kör en <code>rc</code>- eller <code>arrc</code>-fil, en kommandonyckel, <code>set cmd on</code> och en region (<code>region home</code>, annars <code>region default</code>). Utan region skickar den inget, eftersom en flood utan region skulle gå genom alla län."
    },
    {
     "id": "an-3",
     "q": "Vem kan läsa meddelandet? <span class=\"tag\">lou-21</span>",
     "a": "Vem som helst kan kontrollera att noden skickat det, men innehållet (drifttid, klocka, batteri, version, namn) är krypterat till ägarens kommandonyckel. Andra ser att noden finns och hur ofta den hörs av sig. Serverns lista över noder och vilka Observers som hört dem är offentlig."
    },
    {
     "id": "an-4",
     "q": "Kan jag se batteriet på mina noder? <span class=\"tag\">lou-21</span>",
     "a": "Ja. En nod utan wifi skickar sin batterinivå i varje meddelande, och från lou-21 har även en Observer-nods alive-meddelande den. mccontrol visar senaste värdet med ålder och vem som hörde det. Servern sparar bara det senaste meddelandet per nod, ingen historik."
    },
    {
     "id": "an-5",
     "q": "Hör en nod med låg batterinivå av sig mer sällan? <span class=\"tag\">lou-21</span>",
     "a": "Ja. Under <code>announce.low</code> (3600 mV som standard) hörs den av högst var 23:e timme. Under <code>announce.critical</code> (3400 mV) gör den ett direktförsök och går över till meshet bara varannan gång. Ett kort som inte kan läsa sitt batteri hoppar över båda reglerna."
    },
    {
     "id": "an-6",
     "q": "Vad kostar meddelandet i sändningstid? <span class=\"tag\">lou-21</span>",
     "a": "Ungefär 1,6 s i luften vid SF8, 62,5 kHz, CR 4:8, en gång för noden och en gång för varje repeater som skickar det vidare. Nära en Observer-nod blir det två korta direktpaket per dygn i stället för en flood."
    }
   ]
  },
  {
   "h": "lou: skötsel (batterigräns, återsändning, adverts)",
   "items": [
    {
     "id": "up-1",
     "q": "Vad gör lågbatterigränsen? <span class=\"tag\">lou-21</span>",
     "a": "Under 3400 mV slutar noden vidarebefordra andras paket, och över 3700 mV börjar den igen. Den lyssnar fortfarande, svarar sin ägare och skickar sina egna adverts. Tre mätningar med en minuts mellanrum avgör, så en spänningsdipp under en sändning räcker inte. På från början."
    },
    {
     "id": "up-2",
     "q": "Jag har ett LiFePO4-batteri. Vad ska jag ställa in? <span class=\"tag\">lou-21</span>",
     "a": "Standardvärdena passar Li-jon. För LiFePO4 sätter du egna, till exempel <code>set cutoff.stop 2900</code> och <code>set cutoff.resume 3300</code>. Läser kortet batteriet fel visar <code>get cutoff</code> värdet, och <code>set cutoff off</code> stänger av regeln."
    },
    {
     "id": "up-3",
     "q": "Vad händer om radion hänger sig? <span class=\"tag\">lou-21</span>",
     "a": "På noder utan wifi startar en watchdog om en radio som inte hört något på längre tid än tre gånger den längsta tysta perioden senaste dygnet, och minst 30 minuter. Hjälper inte det startar noden om, högst en gång per dygn. <code>set watchdog &lt;minuter&gt;</code>, 0 för av."
    },
    {
     "id": "up-4",
     "q": "Varför kommer min nods advert senare än intervallet säger? <span class=\"tag\">lou-21</span>",
     "a": "<code>advert.spread</code> lägger till en slumpad fördröjning på upp till 60 minuter till nodens egen flood-advert, så att noder som startade samtidigt efter ett strömavbrott inte skickar samtidigt. Adverts skickas inte oftare än förut. <code>set advert.spread 0</code> ger MeshCores exakta intervall."
    },
    {
     "id": "up-5",
     "q": "En nod i närheten skickar adverts med några minuters mellanrum. Kan min repeater strunta i dem? <span class=\"tag\">lou-21</span>",
     "a": "Ja: <code>set advert.limit &lt;n&gt;</code> vidarebefordrar högst n flood-adverts per avsändare på 12 timmar och släpper resten. Avstängt från början. Det är inte samma sak som <code>flood.max.advert</code>, som begränsar hur långt en advert går."
    },
    {
     "id": "up-6",
     "q": "Efter ett strömavbrott slutade companions att uppdatera min nod. Är det åtgärdat? <span class=\"tag\">lou-21</span>",
     "a": "Ja. Noden sparar den senaste tidsstämpel den skickat i en advert, och så länge klockan inte är ställd skickar den en senare än den, så att companions inte längre kastar adverten som en upprepning. Inget behöver ställas in."
    },
    {
     "id": "up-7",
     "q": "Vad är <code>retx</code>-inställningarna? <span class=\"tag\">lou-21</span>",
     "a": "Två regler för att skicka floods vidare, båda avstängda från början: <code>set retx.dups &lt;n&gt;</code> hoppar över en återsändning när n andra kopior hörts, och <code>set retx.stretch &lt;tiondelar&gt;</code> förlänger väntan när kanalen är upptagen. <code>get retx</code> visar båda. Om de hjälper återstår att mäta."
    }
   ]
  },
  {
   "h": "lou: vidarebefordringsfilter",
   "items": [
    {
     "id": "fi-1",
     "q": "Kan jag hindra min repeater från att skicka vidare vissa paket? <span class=\"tag\">lou-21</span>",
     "a": "Ja, med upp till 8 filterregler efter typ, väg, hopp, avsändare eller saknad region, till exempel <code>filter add type=advert hops&gt;3</code>. En ny regel räknar bara vad den skulle ha stoppat tills du slår på den med <code>filter on &lt;n&gt;</code>. Bara vidarebefordringen filtreras, inte det noden hör eller själv skickar."
    },
    {
     "id": "fi-2",
     "q": "Kan ett filter stoppa svaga signaler? <span class=\"tag\">lou-21</span>",
     "a": "Nej, med avsikt: svag trafik visar de svaga länkar som en täckningskarta är till för. Vill du sluta vidarebefordra en hel region använder du MeshCores <code>region denyf</code>. Filtren kan läsas och ändras med fjärrstyrning."
    }
   ]
  },
  {
   "h": "lou: ägarens klocka över meshet",
   "items": [
    {
     "id": "cl-1",
     "q": "Min nod har ingen tidsserver. Hur får den rätt tid? <span class=\"tag\">lou-21</span>",
     "a": "Den hämtar tiden från adverts från dina andra noder, de med samma kommandonyckel, och från ingen annan. Bara noder med fjärrstyrning och kommandonyckel delar med sig av eller tar emot tiden. <code>set clock.mesh on\\|off</code>, på från början."
    },
    {
     "id": "cl-2",
     "q": "Kan jag ställa en nods klocka på distans? <span class=\"tag\">lou-21</span>",
     "a": "Ja, med <code>time &lt;epoch&gt;</code> via fjärrstyrning, över MQTT och över meshet, framåt eller bakåt. Konsolens eget <code>time</code> flyttar fortfarande bara klockan framåt."
    }
   ]
  },
  {
   "h": "lou: signerade automatiska uppdateringar",
   "items": [
    {
     "id": "ot-1",
     "q": "Kan noden uppdatera sig själv?",
     "a": "En Observer-nod kan det: <code>ota check</code> visar vad som finns och <code>ota update</code> installerar det. <code>set ota.auto on</code> (avstängt från början) gör att den kollar var 24:e timme och installerar själv, efter en slumpad väntan på upp till en timme och aldrig mellan 00 och 06 lokal tid (<code>set timezone.offset</code>)."
    },
    {
     "id": "ot-2",
     "q": "Hur vet jag att en uppdatering är äkta?",
     "a": "Varje version signeras med en releasenyckel, som aldrig är kommandonyckeln. Noden kontrollerar signaturen innan den laddar ner något och filens kontrollsumma innan den startar den. En egenbyggd fil utan releasenyckeln vägrar alla uppdateringar."
    },
    {
     "id": "ot-3",
     "q": "Vad händer om en uppdatering är trasig?",
     "a": "Den nya filen behålls först när den visat att den fungerar: den har kört ett signerat kommando, eller skickat till MQTT och gått i tio minuter, och radion har fungerat. Fram till dess går noden tillbaka till den förra filen vid varje omstart. En fil som flashats med kabel rullas aldrig tillbaka."
    },
    {
     "id": "ot-4",
     "q": "Kan noder utan wifi uppdateras trådlöst?",
     "a": "Inte från lou. Ett kort utan wifi uppdateras via USB, eller på nRF52 via Bluetooth med DFU-paketet och appen nRF Connect eller nRF DFU, som vanlig MeshCore. Det finns ingen uppdatering över meshet."
    },
    {
     "id": "ot-4a",
     "q": "Varför går det inte att uppdatera noder över meshet?",
     "a": "För att det tar för lång tid och för mycket sändningstid. Vi mätte skillnaden mellan två av våra versioner (lou-20 och lou-21rc): även som minsta möjliga ändringspaket är en uppdatering 47 kB för en RAK4631, 99 kB för en Heltec V3 utan wifi och 135 kB för en Heltec V3 Observer. Det blir 270 till 770 paket på 1,7 sekunder vardera, 8 till 22 minuter sändningstid till en enda granne. Med 1 % av sändningstiden, vilket är vad en nod rimligen får använda, tar det 13 till 37 timmar per granne och hopp, och alla noder i närheten hör det."
    },
    {
     "id": "ot-4b",
     "q": "Hur stor är en hel firmwarefil jämfört med en uppdatering?",
     "a": "En hel fil är 0,5 till 1,75 MB. Komprimerad är den fortfarande 0,3 till 1 MB, alltså 50 till 170 minuter sändningstid per granne. Därför uppdateras noder utan wifi via USB eller, på nRF52, via Bluetooth."
    },
    {
     "id": "ot-5",
     "q": "Kan jag prova en testversion på en nod? <span class=\"tag\">lou-21</span>",
     "a": "Ja: <code>ota branch beta</code>, sedan <code>ota update</code>. <code>ota branch prod</code> sätter tillbaka noden på de vanliga versionerna. En förhandsversion erbjuds aldrig noder på den vanliga kanalen."
    },
    {
     "id": "ot-6",
     "q": "Kan jag starta en uppdatering på distans?",
     "a": "Ja. <code>ota update</code> och <code>set ota.auto on</code> går att skicka med fjärrstyrning, till en nod i taget."
    }
   ]
  },
  {
   "h": "lou: auto-scope (från lou-22)",
   "items": [
    {
     "id": "as-1",
     "q": "Vad är auto-scope?",
     "a": "Det finns i varje fullständig lou-22-fil (<code>asarrc</code>): kryssa i Auto-scope på den här sidan. En repeater talar om vilken scope companions i närheten ska använda när inget annat är inställt, så att regionen ställs in automatiskt för repeatrar och companions. lou-companion lär sig den från repeatrarna i närheten."
    }
   ]
  },
  {
   "h": "Uppdatera, flasha och gå tillbaka",
   "items": [
    {
     "id": "ud-1",
     "q": "Behåller en uppdatering mina inställningar?",
     "a": "Välj ”Uppdatera” så behåller noden inställningar och identitet. ”Ny installation” raderar hela flashminnet, inställningarna också. <code>.uf2</code>-filerna raderar aldrig något."
    },
    {
     "id": "ud-2",
     "q": "Hur flashar jag ett ESP32-kort?",
     "a": "I Chrome eller Edge trycker du på ”Flasha via USB” på sidan och väljer porten. Sidan kontrollerar filens kontrollsumma, kretsen och flashminnets storlek innan den skriver. Med ”Uppdatera” ser den också till att den nya versionen startar. Kan sidan inte flasha ditt kort finns kommandona under ”Med esptool” nedanför filen."
    },
    {
     "id": "ud-3",
     "q": "Hur flashar jag ett nRF52- eller RP2040-kort?",
     "a": "nRF52: välj ditt kort på sidan och tryck på <b>Flasha via USB</b> i Chrome eller Edge. Eller dubbelklicka på reset så att kortet dyker upp som en USB-enhet, och kopiera dit <code>.uf2</code>-filen. RP2040: håll ned BOOTSEL medan du ansluter kortet och kopiera sedan <code>.uf2</code>-filen. Kortet startar om av sig självt."
    },
    {
     "id": "ud-4",
     "q": "Kortet svarar inte när jag flashar.",
     "a": "Håll ned BOOT, tryck på RESET, släpp BOOT och försök igen. Använd en USB-kabel för data, inte en som bara laddar."
    },
    {
     "id": "ud-5",
     "q": "Jag har flashat en ny version men <code>ver</code> visar fortfarande den gamla.",
     "a": "Flasha den igen från sidan: välj ”Uppdatera” och tryck på ”Flasha via USB”. Sidan ser till att den nya versionen startar, och dina inställningar finns kvar. Noden har uppdaterats över wifi tidigare och startar fortfarande kopian den fick då.<details class=\"esptool\"><summary>Med esptool</summary><p>Det här kommandot gör att kortet startar filen du skrev över USB. Inställningarna finns kvar.</p><pre>esptool.py erase_region 0xe000 0x2000</pre></details>"
    },
    {
     "id": "ud-6",
     "q": "Mitt ESP32-kort kör vanlig MeshCore. Kan jag uppdatera utan att tappa inställningar?",
     "a": "Prova ”Uppdatera” först. Säger sidan att kortet saknar programplats på <code>0x10000</code> eller att filen inte får plats, välj ”Ny installation”. Spara innan dess <code>get prv.key</code> från seriekonsolen, och lägg efteråt tillbaka identiteten med <code>set prv.key &lt;hex&gt;</code> och <code>reboot</code>."
    },
    {
     "id": "ud-7",
     "q": "Min nod kör agessamans Observer. Kan jag byta till lou och behålla allt?",
     "a": "Ja: en uppdatering behåller alla inställningar, även wifi och MQTT-platserna. Slå sedan på det du vill ha: <code>set autoreply on</code>, eller en kommandonyckel och <code>set cmd on</code>. Därefter hämtar noden sina uppdateringar från lou-versionerna."
    },
    {
     "id": "ud-8",
     "q": "Vad ändras när jag uppdaterar från lou-20? <span class=\"tag\">lou-21</span>",
     "a": "En Observer-nod med <code>ar</code> eller <code>rc</code> går över till den fulla filen, och funktionen den saknade är avstängd: <code>set autoreply on</code>, eller <code>set cmd on</code> och <code>reboot</code>. Det gamla kommandoformatet är borta, så använd en aktuell mccontrol. Reläet blir <code>any</code> som standard, så kör <code>set relay own</code> om du vill hålla det för dig själv."
    },
    {
     "id": "ud-9",
     "q": "Vilken version ger sidan mig?",
     "a": "Den senaste fullständiga versionen, om du inte väljer en annan under ”Version”. Alla filer finns också bland versionerna på GitHub. En förhandsversion är till för testare, och ingen nod uppdaterar sig till den av sig själv."
    },
    {
     "id": "ud-10",
     "q": "Hur går jag tillbaka till vanlig MeshCore eller Observern?",
     "a": "Flasha med kabel: vanlig MeshCore från MeshCores officiella flasher, eller Observern från observer.gessaman.com. Spara <code>get prv.key</code> först, så att du kan behålla nodens identitet efter en ny installation. En lou-nod byter aldrig till dem trådlöst, eftersom den bara tar uppdateringar från lou-kanalen."
    },
    {
     "id": "ud-11",
     "q": "Kan jag gå tillbaka till en äldre lou-version?",
     "a": "Ja, med kabel. Trådlöst erbjuds aldrig en lägre version. Inställningsfilerna växer bara, så en äldre lou läser de inställningar den känner till, och kommandonyckel, räknare och plats finns kvar även tillbaka till lou-18. Autosvaret i firmware äldre än inställningsformat 5 startar avstängt."
    }
   ]
  }
 ]
};
