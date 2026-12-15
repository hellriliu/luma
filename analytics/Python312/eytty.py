m=[]
for n in range(1000000000):
    b=bin(n)[2:]
    v=str(n)
    v=v.replace('0', '2').replace('4', '2').replace('6','2').replace('8','2')
    v = v.replace('3', '1').replace('5', '1').replace('7', '1').replace('9', '1')
    if v.count('2')>v.count('1'):
        b+='1'
    elif v.count('1')>v.count('2'):
        b+='0'
    r=int(b, 2)
    if r>=876544 and r<=1234567899:
        m.append(r)
print(len(m))
